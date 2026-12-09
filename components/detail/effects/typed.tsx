"use client";

import { useEffect, useRef } from "react";
import { reducedMotion, whileVisible } from "./shared";

const STATEMENT =
  "This sentence is written by your own scroll. Every word owns a slice of the run, so the last word lands on the last pixel and there is nothing left to scroll to. Go back up and it unwrites itself: the words are at a position, not partway through a performance.";
/** The first sentence, which the page writes by itself on arrival. */
const OPENING = 8;
/** The share of the run that writes; the rest brings in what stands under the sentence. */
const WRITTEN = 0.8;

/**
 * The Color Chart's statement: the page holds still and a strip of empty
 * height is scrolled through, each word appearing at its own slice of it.
 */
export default function Typed() {
  const scroller = useRef<HTMLDivElement>(null);
  const foot = useRef<HTMLParagraphElement>(null);
  const words = STATEMENT.split(" ");

  useEffect(() => {
    const scroll = scroller.current!;
    if (reducedMotion()) return;
    scroll.classList.add("is-live");
    const spans = [...scroll.querySelectorAll<HTMLElement>(".fx-typed-word")];
    let shown = -1;
    const write = () => {
      const max = scroll.scrollHeight - scroll.clientHeight;
      const p = max > 0 ? scroll.scrollTop / max : 1;
      const n = Math.min(spans.length, Math.floor((p / WRITTEN) * spans.length + 0.0001));
      if (n !== shown) {
        spans.forEach((s, i) => s.classList.toggle("is-written", i < n));
        shown = n;
      }
      // What is under it rises out of a blur over the last fifth.
      const late = Math.min(1, Math.max(0, (p - WRITTEN) / (1 - WRITTEN)));
      const f = foot.current!;
      f.style.opacity = String(late);
      f.style.filter = `blur(${((1 - late) * 6).toFixed(2)}px)`;
      f.style.transform = `translateY(${((1 - late) * 14).toFixed(1)}px)`;
    };
    scroll.addEventListener("scroll", write, { passive: true });
    write();

    // On arrival the page travels the first sentence's slices itself, over 1.2s, and stops there.
    // It is the same scroll, so the reader can take it straight back up.
    let frame = 0, opened = false;
    const stop = whileVisible(scroll, () => {
      if (opened || scroll.scrollTop > 0) return () => undefined;
      opened = true;
      const max = scroll.scrollHeight - scroll.clientHeight;
      const to = ((OPENING + 0.5) / spans.length) * WRITTEN * max;
      const start = performance.now();
      const cancel = () => cancelAnimationFrame(frame);
      const tick = (t: number) => {
        const k = Math.min(1, (t - start) / 1200);
        scroll.scrollTop = to * (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
        if (k < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
      scroll.addEventListener("wheel", cancel, { passive: true, once: true });
      scroll.addEventListener("touchstart", cancel, { passive: true, once: true });
      return cancel;
    });
    return () => {
      stop();
      scroll.removeEventListener("scroll", write);
    };
  }, []);

  return (
    <div ref={scroller} className="fx-scroll fx-typed" tabIndex={0} aria-label="A sentence written word by word as you scroll inside">
      <div className="fx-run">
        <div className="fx-pin">
          <p className="fx-typed-text">
            {words.map((w, i) => (
              <span key={i}>
                <span className="fx-typed-word">{w}</span>{" "}
              </span>
            ))}
          </p>
          <p ref={foot} className="fx-typed-foot">
            Order yours <span aria-hidden="true">↗</span>
          </p>
        </div>
      </div>
    </div>
  );
}
