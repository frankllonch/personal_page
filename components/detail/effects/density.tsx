"use client";

import { useMemo, useRef, useState } from "react";
import { blocks, EASE, nextHue, reducedMotion } from "./shared";

/** The row height is the only thing the control changes. Labelled, as on the site, by how many works fit a screen. */
const DENSITIES = [
  { label: "24", unit: 58 },
  { label: "60", unit: 30 },
  { label: "154", unit: 15 },
] as const;
const MORPH_MS = 500;

/** Three densities for the grid; every painting travels to its new place instead of jumping. */
export default function Density() {
  const grid = useRef<HTMLDivElement>(null);
  const tiles = useMemo(() => blocks(90, 5), []);
  const [at, setAt] = useState(1);
  const [paint, setPaint] = useState<string>();

  const choose = (i: number) => {
    if (i === at) return;
    const el = grid.current!;
    const items = [...el.querySelectorAll<HTMLElement>(".fx-tile")];
    const before = items.map((t) => t.getBoundingClientRect());
    // Changed by hand so the new places can be read in the same frame; React then agrees.
    el.style.setProperty("--unit", `${DENSITIES[i].unit}px`);
    setAt(i);
    setPaint(nextHue());
    if (reducedMotion()) return;
    items.forEach((t, k) => {
      const a = before[k];
      const b = t.getBoundingClientRect();
      if (!b.width || !b.height) return;
      t.animate(
        [
          { transformOrigin: "0 0", transform: `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${a.width / b.width}, ${a.height / b.height})` },
          { transformOrigin: "0 0", transform: "none" },
        ],
        { duration: MORPH_MS, easing: EASE },
      );
    });
  };

  return (
    <div className="fx-density">
      <div className="fx-density-bar" role="group" aria-label="Works per screen">
        {DENSITIES.map((d, i) => (
          <button key={d.label} type="button" aria-pressed={i === at} style={i === at && paint ? { color: paint } : undefined} onClick={() => choose(i)}>
            {d.label}
          </button>
        ))}
      </div>
      <div ref={grid} className="fx-density-grid" style={{ "--unit": `${DENSITIES[at].unit}px` } as React.CSSProperties}>
        {tiles.map((t, i) => (
          <span key={i} className="fx-tile" style={{ "--a": t.a, background: t.color } as React.CSSProperties} />
        ))}
      </div>
    </div>
  );
}
