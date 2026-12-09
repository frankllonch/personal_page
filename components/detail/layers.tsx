"use client";

import { useEffect, useRef, useState } from "react";
import type { LayersBlock } from "@/lib/details/types";

/**
 * An exploded stack of planes in CSS 3D. It turns slowly by itself; dragging
 * sideways turns it, dragging up and down tilts it. Pointing at a plane or at
 * its name in the list lifts that plane out of the stack.
 */
export default function Layers({ block }: { block: LayersBlock }) {
  const stack = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<number | null>(null);
  const n = block.layers.length;

  useEffect(() => {
    const el = stack.current;
    const pad = el?.parentElement;
    if (!el || !pad) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let x = 60;
    let z = -42;
    let drag: { px: number; py: number } | null = null;
    let raf = 0;
    let visible = false;
    const apply = () => {
      el.style.transform = `rotateX(${x}deg) rotateZ(${z}deg)`;
    };
    apply();

    const down = (e: PointerEvent) => {
      drag = { px: e.clientX, py: e.clientY };
      pad.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!drag) return;
      z -= (e.clientX - drag.px) * 0.4;
      x = Math.max(25, Math.min(80, x - (e.clientY - drag.py) * 0.3));
      drag = { px: e.clientX, py: e.clientY };
      apply();
    };
    const up = () => {
      drag = null;
    };
    pad.addEventListener("pointerdown", down);
    pad.addEventListener("pointermove", move);
    pad.addEventListener("pointerup", up);
    pad.addEventListener("pointercancel", up);

    const frame = () => {
      if (!drag) {
        z -= 0.06;
        apply();
      }
      if (visible) raf = requestAnimationFrame(frame);
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting && !still;
      cancelAnimationFrame(raf);
      if (visible) raf = requestAnimationFrame(frame);
    });
    io.observe(pad);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      pad.removeEventListener("pointerdown", down);
      pad.removeEventListener("pointermove", move);
      pad.removeEventListener("pointerup", up);
      pad.removeEventListener("pointercancel", up);
    };
  }, []);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] border border-line">
      <div className="layers-pad" style={{ "--layers-n": n } as React.CSSProperties}>
        <div ref={stack} className="layers-stack">
          {block.layers.map((l, i) => (
            <div
              key={l.label}
              className={`layers-plane layers-${l.pattern}`}
              data-active={active === i || undefined}
              style={{ "--i": i } as React.CSSProperties}
              onPointerEnter={() => setActive(i)}
              onPointerLeave={() => setActive(null)}
            >
              <span className="label">{l.label}</span>
            </div>
          ))}
        </div>
      </div>
      <ol className="border-t lg:border-t-0 lg:border-l border-line">
        {block.layers.map((l, i) => (
          <li key={l.label}>
            <button
              type="button"
              className="layers-item"
              data-active={active === i || undefined}
              onPointerEnter={() => setActive(i)}
              onPointerLeave={() => setActive(null)}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(null)}
              onClick={() => setActive(i)}
            >
              <span className="label soft w-6 shrink-0">{String(i + 1).padStart(2, "0")}</span>
              <span>
                <span className="block font-bold text-lg tracking-tight leading-tight">{l.label}</span>
                <span className="block mt-1 text-[14px] leading-snug soft">{l.note}</span>
              </span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
