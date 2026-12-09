"use client";

import { useEffect, useRef } from "react";
import { HUES, reducedMotion } from "./shared";

/** The most it leans, in degrees; how much it lifts; the follow's time constant and the settle, in ms. */
const MAX = 6;
const LIFT = 1.015;
const FOLLOW = 110;

/** Leans a painting towards the pointer, and lets it settle back when the pointer leaves. */
export default function Tilt() {
  const inner = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = inner.current!;
    if (reducedMotion()) return;
    let box: DOMRect | null = null;
    let goal = { x: 0, y: 0 };
    let now = { x: 0, y: 0 };
    let frame = 0, last = 0;

    const tick = (t: number) => {
      const dt = last ? Math.min(64, t - last) : 16;
      last = t;
      const k = 1 - Math.exp(-dt / FOLLOW);
      now = { x: now.x + (goal.x - now.x) * k, y: now.y + (goal.y - now.y) * k };
      // The lift rises with the lean rather than jumping in at the first move.
      const reach = Math.min(1, Math.hypot(now.x, now.y) * 2);
      const s = 1 + (LIFT - 1) * Math.max(reach, 0.6);
      el.style.transform = `rotateY(${(now.x * MAX).toFixed(3)}deg) rotateX(${(-now.y * MAX).toFixed(3)}deg) scale(${s.toFixed(4)})`;
      frame = requestAnimationFrame(tick);
    };
    const lean = (e: PointerEvent) => {
      if (!box) box = el.getBoundingClientRect();
      if (!box.width || !box.height) return;
      goal = {
        x: Math.max(-1, Math.min(1, ((e.clientX - box.left) / box.width) * 2 - 1)),
        y: Math.max(-1, Math.min(1, ((e.clientY - box.top) / box.height) * 2 - 1)),
      };
      el.classList.add("is-tilting");
      if (!frame) frame = requestAnimationFrame(tick);
    };
    const rest = () => {
      box = null;
      cancelAnimationFrame(frame);
      frame = 0;
      last = 0;
      now = { x: 0, y: 0 };
      el.classList.remove("is-tilting");
      // Handed back to the stylesheet's own settle transition from here.
      el.style.transform = "";
    };
    el.addEventListener("pointerdown", lean);
    el.addEventListener("pointermove", lean);
    el.addEventListener("pointerleave", rest);
    el.addEventListener("pointercancel", rest);
    return () => {
      rest();
      el.removeEventListener("pointerdown", lean);
      el.removeEventListener("pointermove", lean);
      el.removeEventListener("pointerleave", rest);
      el.removeEventListener("pointercancel", rest);
    };
  }, []);

  return (
    <div className="fx-tilt">
      <div ref={inner} className="fx-tilt-inner" style={{ background: HUES[3] }}>
        <span style={{ background: HUES[1] }} />
        <span style={{ background: HUES[14] }} />
      </div>
    </div>
  );
}
