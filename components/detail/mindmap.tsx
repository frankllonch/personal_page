"use client";

import { useEffect, useRef, useState } from "react";
import type { MindmapBlock } from "@/lib/details/types";

const ROW = 30;
const GAP = 20;

interface Placed {
  label: string;
  /** Node position, and which way its leaves run (1 right, -1 left). */
  x: number;
  y: number;
  dir: 1 | -1;
  leaves: { label: string; x: number; y: number }[];
}

/** Leaves of each branch stacked in a column; the branch sits at their middle. */
function column(branches: MindmapBlock["branches"], x: number, leafX: number, dir: 1 | -1) {
  let y = 0;
  const placed: Placed[] = branches.map((b) => {
    const leaves = b.leaves.map((label, i) => ({ label, x: leafX, y: y + i * ROW }));
    const mid = y + ((b.leaves.length - 1) * ROW) / 2;
    y += b.leaves.length * ROW + GAP;
    return { label: b.label, x, y: mid, dir, leaves };
  });
  return { placed, height: y - GAP };
}

const curve = (x1: number, y1: number, x2: number, y2: number) => {
  const m = (x1 + x2) / 2;
  return `M${x1},${y1} C${m},${y1} ${m},${y2} ${x2},${y2}`;
};

/**
 * A mind map drawn at the width it is given: branches to both sides of the
 * centre when there is room, a single tree down the left edge when there is
 * not. One SVG unit is one pixel, so type never shrinks.
 */
export default function Mindmap({ block }: { block: MindmapBlock }) {
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  const [hot, setHot] = useState<string | null>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const wide = w >= 820;
  const cw = block.center.length * 10.5 + 36;
  const label = `${block.center}: ${block.branches.map((b) => b.label).join(", ")}`;

  return (
    <div className="border border-line p-3 sm:p-6">
      <div ref={box}>{w > 0 && (wide ? <Wide block={block} w={w} cw={cw} label={label} hot={hot} setHot={setHot} /> : <Narrow block={block} w={w} cw={cw} label={label} />)}</div>
    </div>
  );
}

interface DrawProps {
  block: MindmapBlock;
  w: number;
  cw: number;
  label: string;
}

/** Branches to both sides of the centre. */
function Wide({ block, w, cw, label, hot, setHot }: DrawProps & { hot: string | null; setHot: (v: string | null) => void }) {
  const half = Math.ceil(block.branches.length / 2);
  const arm = Math.min(300, w * 0.22);
  const right = column(block.branches.slice(0, half), w / 2 + arm, w / 2 + arm + 110, 1);
  const left = column(block.branches.slice(half), w / 2 - arm, w / 2 - arm - 110, -1);
  const h = Math.max(right.height, left.height) + 56;
  // Centre each side vertically in the drawing.
  for (const side of [right, left]) {
    const dy = (h - side.height) / 2 + ROW / 2;
    side.placed.forEach((b) => {
      b.y += dy;
      b.leaves.forEach((l) => (l.y += dy));
    });
  }
  const cx = w / 2;
  const cy = h / 2;

  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} role="img" aria-label={label} className="block">
      {[...right.placed, ...left.placed].map((b) => (
        <g key={b.label} className="mm-branch" data-dim={(hot !== null && hot !== b.label) || undefined} onPointerEnter={() => setHot(b.label)} onPointerLeave={() => setHot(null)}>
          {/* An invisible target so the whole branch answers the pointer. */}
          <rect x={b.dir === 1 ? b.x - 50 : b.x - 260} y={b.leaves[0].y - ROW} width={310} height={b.leaves.length * ROW + ROW} fill="transparent" />
          <path className="mm-edge" d={curve(cx + (b.dir * cw) / 2, cy, b.x, b.y)} />
          {b.leaves.map((l) => (
            <g key={l.label}>
              <path className="mm-edge" d={curve(b.x, b.y, l.x - b.dir * 8, l.y)} />
              <text className="mm-leaf" x={l.x} y={l.y} dy="0.35em" textAnchor={b.dir === 1 ? "start" : "end"}>
                {l.label}
              </text>
            </g>
          ))}
          <circle className="mm-node" cx={b.x} cy={b.y} r={4.5} />
          <text className="mm-label" x={b.x} y={b.y - 12} textAnchor="middle">
            {b.label}
          </text>
        </g>
      ))}
      <rect x={cx - cw / 2} y={cy - 22} width={cw} height={44} fill="var(--accent)" />
      <text x={cx} y={cy} dy="0.35em" textAnchor="middle" className="mm-centre">
        {block.center}
      </text>
    </svg>
  );
}

/** One tree down the left edge: a trunk, a row per branch, its leaves indented under it. */
function Narrow({ block, w, cw, label }: DrawProps) {
  let y = 36 + ROW;
  const rows = block.branches.map((b) => {
    const top = y;
    y += (b.leaves.length + 1) * ROW + GAP / 2;
    return { ...b, y: top };
  });
  const h = y;
  const last = rows[rows.length - 1];

  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} role="img" aria-label={label} className="block">
      <path className="mm-edge" d={`M10,36 V${last.y}`} />
      {rows.map((b) => (
        <g key={b.label}>
          <path className="mm-edge" d={`M10,${b.y} H26 M38,${b.y + 12} V${b.y + b.leaves.length * ROW}`} />
          <circle className="mm-node" cx={30} cy={b.y} r={4.5} />
          <text className="mm-label" x={44} y={b.y} dy="0.35em">
            {b.label}
          </text>
          {b.leaves.map((l, i) => (
            <g key={l}>
              <path className="mm-edge" d={`M38,${b.y + (i + 1) * ROW} H52`} />
              <text className="mm-leaf" x={60} y={b.y + (i + 1) * ROW} dy="0.35em">
                {l}
              </text>
            </g>
          ))}
        </g>
      ))}
      <rect x={0} y={0} width={cw} height={36} fill="var(--accent)" />
      <text x={cw / 2} y={18} dy="0.35em" textAnchor="middle" className="mm-centre">
        {block.center}
      </text>
    </svg>
  );
}
