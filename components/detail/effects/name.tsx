"use client";

import { useEffect, useMemo, useRef } from "react";
import { blocks } from "./shared";

/**
 * Over a painting the pointer becomes its name: title and year, read from
 * the tile, drawn in the negative where the arrow would be.
 */
export default function Name() {
  const stage = useRef<HTMLDivElement>(null);
  const cursor = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const tiles = useMemo(() => blocks(8, 11), []);

  useEffect(() => {
    const root = stage.current!;
    const el = cursor.current!;
    const move = (e: PointerEvent) => {
      const box = root.getBoundingClientRect();
      const tile = (e.target as Element | null)?.closest?.<HTMLElement>(".fx-tile");
      if (tile) {
        const text = `${tile.dataset.title}, ${tile.dataset.year}`;
        if (label.current!.textContent !== text) label.current!.textContent = text;
      }
      // Snapped, not trailing: it is standing in for the pointer.
      el.style.transform = `translate3d(${(e.clientX - box.left).toFixed(1)}px, ${(e.clientY - box.top).toFixed(1)}px, 0)`;
      el.classList.toggle("is-visible", !!tile);
    };
    const clear = () => el.classList.remove("is-visible");
    root.addEventListener("pointermove", move);
    root.addEventListener("pointerdown", move);
    root.addEventListener("pointerleave", clear);
    root.addEventListener("pointercancel", clear);
    return () => {
      root.removeEventListener("pointermove", move);
      root.removeEventListener("pointerdown", move);
      root.removeEventListener("pointerleave", clear);
      root.removeEventListener("pointercancel", clear);
    };
  }, []);

  return (
    <div ref={stage} className="fx-name">
      <div className="fx-name-grid">
        {tiles.map((t) => (
          <span key={t.title} className="fx-tile" data-title={t.title} data-year={t.year} style={{ "--a": t.a, background: t.color } as React.CSSProperties} />
        ))}
      </div>
      <div ref={cursor} className="fx-cursor" aria-hidden="true">
        <span ref={label} className="fx-cursor-label" />
      </div>
    </div>
  );
}
