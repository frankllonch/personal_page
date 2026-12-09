"use client";

import { useEffect, useRef } from "react";
import { reducedMotion } from "./shared";

/** What the churn draws from. One character means a mask rather than noise. */
const GLYPHS = "*";
/** How long a character holds one piece of nonsense before taking another, ms. */
const STEP = 100;
/** How far either side of the pointer the churn reaches, px. */
const RADIUS = 55;

const WORDS = ["What’s Color?", "Claudia Valsells", "Exhibitions"] as const;

/**
 * The other hover: only the letters under the pointer churn, thinning out
 * towards the edge of its reach, and the rest of the word stays as it is.
 */
export default function Scramble() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (reducedMotion()) return;
    const undo: (() => void)[] = [];
    for (const word of root.current!.querySelectorAll<HTMLElement>("[data-scram]")) {
      const cells = [...word.querySelectorAll<HTMLElement>(".fx-scram")];
      // Measured while the word is still itself, so a changed letter never moves its neighbours.
      const widths = cells.map((c) => c.getBoundingClientRect().width / (parseFloat(getComputedStyle(c).fontSize) || 1));
      cells.forEach((c, i) => c.style.setProperty("--w", `${widths[i].toFixed(4)}em`));

      let frame = 0, pointer = 0, piece = -1, on = false;
      let centres: number[] = [];
      const settle = () => {
        on = false;
        cancelAnimationFrame(frame);
        frame = 0;
        for (const c of cells) c.textContent = c.dataset.ch ?? "";
      };
      const tick = () => {
        if (!on) return;
        const now = Math.floor(performance.now() / STEP);
        if (now !== piece) {
          piece = now;
          cells.forEach((c, i) => {
            // Certain at the pointer, thinning to nothing at the edge: the churn frays rather than stopping at a line.
            const chance = 1 - Math.abs(centres[i] - pointer) / RADIUS;
            c.textContent = chance > 0 && Math.random() < chance ? GLYPHS[Math.floor(Math.random() * GLYPHS.length)] : (c.dataset.ch ?? "");
          });
        }
        frame = requestAnimationFrame(tick);
      };
      const enter = (e: PointerEvent) => {
        pointer = e.clientX;
        centres = cells.map((c) => {
          const b = c.getBoundingClientRect();
          return b.left + b.width / 2;
        });
        if (!on) {
          on = true;
          frame = requestAnimationFrame(tick);
        }
      };
      const move = (e: PointerEvent) => {
        if (!on) enter(e);
        pointer = e.clientX;
      };
      word.addEventListener("pointerenter", enter);
      word.addEventListener("pointerdown", enter);
      word.addEventListener("pointermove", move);
      word.addEventListener("pointerleave", settle);
      word.addEventListener("pointercancel", settle);
      undo.push(() => {
        settle();
        word.removeEventListener("pointerenter", enter);
        word.removeEventListener("pointerdown", enter);
        word.removeEventListener("pointermove", move);
        word.removeEventListener("pointerleave", settle);
        word.removeEventListener("pointercancel", settle);
      });
    }
    return () => undo.forEach((f) => f());
  }, []);

  return (
    <div ref={root} className="fx-scram-stage">
      {WORDS.map((word) => (
        <div key={word} className="fx-scram-word" data-scram>
          <span aria-hidden="true">
            {[...word].map((c, i) =>
              c.trim() ? (
                <span key={i} className="fx-scram" data-ch={c}>
                  {c}
                </span>
              ) : (
                c
              ),
            )}
          </span>
          <span className="sr-only">{word}</span>
        </div>
      ))}
    </div>
  );
}
