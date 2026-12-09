"use client";

import { useEffect, useRef } from "react";
import { createOil } from "./oil";
import { HUES, reducedMotion } from "./shared";

/** How fast it catches up, as a share of the way per 120th of a second. */
const FOLLOW = 0.47;
/** The second, smaller push as the button comes up. */
const RELEASE = 0.4;

/**
 * The site's pointer: a ball, the negative of whatever is under it, that
 * grows over anything that can be clicked and wobbles like oil when it is.
 */
export default function Ball() {
  const stage = useRef<HTMLDivElement>(null);
  const ball = useRef<HTMLDivElement>(null);
  const dot = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const root = stage.current!;
    const el = ball.current!;
    const still = reducedMotion();
    const oil = still ? null : createOil(el, dot.current!);
    let tx = 0, ty = 0, x = 0, y = 0;
    let placed = false, frame = 0, tickedAt = 0;

    const draw = () => {
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    };
    const tick = (time: number) => {
      const elapsed = tickedAt ? Math.min(Math.max(time - tickedAt, 1), 100) : 1000 / 120;
      tickedAt = time;
      const ease = still ? 1 : 1 - Math.pow(1 - FOLLOW, elapsed / (1000 / 120));
      const fromX = x, fromY = y;
      x += (tx - x) * ease;
      y += (ty - y) * ease;
      draw();
      const arriving = Math.abs(tx - x) > 0.1 || Math.abs(ty - y) > 0.1;
      if (arriving) oil?.drag((x - fromX) / elapsed, (y - fromY) / elapsed, elapsed);
      else oil?.drag(0, 0, elapsed);
      frame = arriving ? requestAnimationFrame(tick) : 0;
      if (!frame) tickedAt = 0;
    };

    const move = (e: PointerEvent) => {
      const box = root.getBoundingClientRect();
      tx = e.clientX - box.left;
      ty = e.clientY - box.top;
      // Start where the pointer is, or it swoops in from the corner.
      if (!placed) {
        placed = true;
        x = tx;
        y = ty;
        draw();
      }
      el.classList.add("is-on");
      el.classList.toggle("is-hover", !!(e.target as Element | null)?.closest?.("[data-click]"));
      if (!frame) frame = requestAnimationFrame(tick);
    };
    const down = (e: PointerEvent) => {
      move(e);
      el.classList.add("is-down");
      oil?.kick();
    };
    const up = () => {
      if (el.classList.contains("is-down")) oil?.kick(RELEASE);
      el.classList.remove("is-down");
    };
    const leave = () => {
      el.classList.remove("is-on", "is-down", "is-hover");
      placed = false;
    };

    root.addEventListener("pointermove", move);
    root.addEventListener("pointerdown", down);
    root.addEventListener("pointerup", up);
    root.addEventListener("pointerleave", leave);
    root.addEventListener("pointercancel", leave);
    return () => {
      cancelAnimationFrame(frame);
      root.removeEventListener("pointermove", move);
      root.removeEventListener("pointerdown", down);
      root.removeEventListener("pointerup", up);
      root.removeEventListener("pointerleave", leave);
      root.removeEventListener("pointercancel", leave);
      oil?.destroy();
    };
  }, []);

  return (
    <div ref={stage} className="fx-ball-stage">
      <div className="fx-ball-swatches" aria-hidden="true">
        {[HUES[1], HUES[4], HUES[7], HUES[2], HUES[14], HUES[10]].map((c) => (
          <span key={c} style={{ background: c }} />
        ))}
      </div>
      <p className="fx-ball-line">
        Move over the colours, then <span data-click>click anywhere</span>.
      </p>
      <div className="fx-ball-links">
        <span data-click>Artwork</span>
        <span data-click>Exhibitions</span>
        <span data-click>About</span>
      </div>
      <div ref={ball} className="fx-ball" aria-hidden="true">
        <span ref={dot} className="fx-ball-dot" />
      </div>
    </div>
  );
}
