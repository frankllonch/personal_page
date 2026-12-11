"use client";

import { useEffect, useRef } from "react";
import { onIntroDone } from "@/lib/intro";

/**
 * The head at the top of the page. Not a 3D model: 41 stills cut out of a
 * phone video of the head turning (public/face/00.webp … 40.webp, left profile
 * to right), and the cursor picks which one is drawn, so the head follows it.
 * Scrolling turns it too, which is all a touch screen gets.
 *
 * The server sends the front-facing still; the other frames are fetched only
 * after the intro loader has left, and not at all under prefers-reduced-motion
 * or Save-Data, where the still simply stays.
 */
const COUNT = 41;
const FRONT = 24; // the frame that looks straight ahead
const W = 600;
const H = 596;

const src = (i: number) => `/face/${String(i).padStart(2, "0")}.webp`;

export default function Face() {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = box.current;
    const cv = canvas.current;
    const ctx = cv?.getContext("2d");
    if (!el || !cv || !ctx) return;

    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (saveData || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const hover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const frames: HTMLImageElement[] = [];
    let ready = false;
    let visible = true;
    let raf = 0;
    let cursor = 0; // -1 (far left) … 1 (far right), 0 is straight ahead
    let lift = 0; // -1 (top) … 1 (bottom)
    let pos = FRONT; // the frame on screen, fractional while it eases
    let drawn = -1;
    let sx = 0;
    let sy = 0;

    const target = () => {
      // One full turn by the time the head has scrolled out under the top bar.
      const scrolled = Math.min(1, Math.max(0, window.scrollY / (el.offsetTop + el.offsetHeight * 0.8)));
      const t = Math.min(1, Math.max(-1, hover ? cursor + scrolled * 0.6 : scrolled));
      return t < 0 ? FRONT + t * FRONT : FRONT + t * (COUNT - 1 - FRONT);
    };

    const tick = () => {
      raf = 0;
      const to = target();
      pos += (to - pos) * 0.16;
      sx += (cursor * 10 - sx) * 0.12;
      sy += (lift * 8 - sy) * 0.12;
      const settled = Math.abs(to - pos) < 0.01 && Math.abs(cursor * 10 - sx) < 0.05 && Math.abs(lift * 8 - sy) < 0.05;
      if (settled) pos = to;
      const i = Math.round(pos);
      if (i !== drawn) {
        ctx.clearRect(0, 0, W, H);
        ctx.drawImage(frames[i], 0, 0);
        drawn = i;
      }
      // A few pixels of drift toward the cursor, so the head leans as well as turns.
      cv.style.transform = `translate3d(${sx.toFixed(2)}px, ${sy.toFixed(2)}px, 0)`;
      if (!settled) raf = requestAnimationFrame(tick);
    };
    const wake = () => {
      if (ready && visible && !raf) raf = requestAnimationFrame(tick);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const r = el.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height * 0.45;
      // The far edge of the window on either side is a full turn, however
      // much room that side has.
      const dx = e.clientX - cx;
      const room = Math.max(r.width, dx < 0 ? cx : window.innerWidth - cx);
      cursor = Math.min(1, Math.max(-1, dx / (room * 0.85)));
      lift = Math.min(1, Math.max(-1, (e.clientY - cy) / (window.innerHeight * 0.5)));
      wake();
    };

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      wake();
    });
    io.observe(el);

    let cancelled = false;
    const stopWaiting = onIntroDone(() => {
      Promise.all(
        Array.from({ length: COUNT }, (_, i) => {
          const img = new Image();
          img.src = src(i);
          frames[i] = img;
          return img.decode();
        }),
      )
        .then(() => {
          if (cancelled) return;
          ready = true;
          ctx.drawImage(frames[FRONT], 0, 0);
          drawn = FRONT;
          el.dataset.live = "";
          if (hover) window.addEventListener("pointermove", onMove, { passive: true });
          window.addEventListener("scroll", wake, { passive: true });
          wake();
        })
        .catch(() => {}); // a frame failed: the still stays
    });

    return () => {
      cancelled = true;
      stopWaiting();
      io.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", wake);
    };
  }, []);

  return (
    <div ref={box} className="face" style={{ aspectRatio: `${W} / ${H}` }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src(FRONT)} width={W} height={H} alt="Frank Llonch" draggable={false} />
      <canvas ref={canvas} width={W} height={H} aria-hidden="true" />
    </div>
  );
}
