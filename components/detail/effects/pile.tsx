"use client";

import { useEffect, useMemo, useRef } from "react";
import { blocks, reducedMotion, seeded, whileVisible } from "./shared";

/* The site's own figures (client/pile.ts), with the scatter pulled in to fit a box. */
const SCATTER = { spreadX: 0.86, spreadY: 0.62, size: 0.3 };
const MOTION = { stagger: 0.26, seed: 38 };
/** fastest: the least time the whole unfold takes, in seconds; follow: how softly it trails a slower scroll; soft: how gently each lands. */
const PACE = { fastest: 1.2, follow: 0.12, soft: 0.7 };
/** How the paintings float while they wait, and drift from the pointer. */
const WATER = { reach: 0.16, drag: 2.2, push: 700, still: 0.2, fast: 900, thick: 3, home: 1, limit: 0.2, bob: 5, sway: 7 };

interface Target { tx: number; ty: number; w: number; h: number; s: number; ox: number; oy: number; delay: number }
interface Drift { x: number; y: number; vx: number; vy: number; phase: number }

/**
 * The gallery's opening: every painting gathered in one pile, dealt into the
 * grid by the scroll and gathered back by it. The grid is the real layout;
 * the pile is only a transform on each tile.
 */
export default function Pile() {
  const scroller = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const cue = useRef<HTMLDivElement>(null);
  const tiles = useMemo(() => blocks(34), []);

  useEffect(() => {
    const scroll = scroller.current!;
    const frameEl = stage.current!;
    if (reducedMotion()) return;
    scroll.classList.add("is-live");

    let targets: Target[] = [];
    let els: HTMLElement[] = [];
    let drifts: Drift[] = [];
    let W = 0, H = 0;
    const measure = () => {
      els = [...grid.current!.querySelectorAll<HTMLElement>(".fx-tile")].filter((t) => t.offsetParent !== null);
      const box = frameEl.getBoundingClientRect();
      W = box.width;
      H = box.height;
      const seed = MOTION.seed * 7919;
      const wait = seeded(seed + 17);
      const size = H * SCATTER.size;
      for (const t of els) t.style.transform = "";
      targets = els.map((t, i) => {
        const r = t.getBoundingClientRect();
        const rand = seeded(seed + i * 101);
        return {
          tx: r.left - box.left + r.width / 2,
          ty: r.top - box.top + r.height / 2,
          w: r.width,
          h: r.height,
          s: r.height ? size / r.height : 1,
          ox: ((rand() * 2 - 1) * W * SCATTER.spreadX) / 2,
          oy: ((rand() * 2 - 1) * H * SCATTER.spreadY) / 2,
          delay: MOTION.stagger * wait(),
        };
      });
      drifts = els.map((_, i) => drifts[i] ?? { x: 0, y: 0, vx: 0, vy: 0, phase: seeded(i + 5)() * Math.PI * 2 });
      els.forEach((t, i) => (t.style.zIndex = String(els.length - i)));
    };

    const finger = { x: 0, y: 0, vx: 0, vy: 0, at: 0, on: false };
    const move = (e: PointerEvent) => {
      const box = frameEl.getBoundingClientRect();
      const x = e.clientX - box.left, y = e.clientY - box.top;
      const now = performance.now();
      const dt = Math.max(1, now - finger.at) / 1000;
      if (finger.on) {
        finger.vx = (x - finger.x) / dt;
        finger.vy = (y - finger.y) / dt;
      }
      finger.x = x;
      finger.y = y;
      finger.at = now;
      finger.on = true;
    };
    const out = () => (finger.on = false);
    scroll.addEventListener("pointermove", move);
    scroll.addEventListener("pointerleave", out);

    const soften = (e: number) => e + PACE.soft * (e * e * (3 - 2 * e) - e);
    let unfold = 0;

    const run = () => {
      measure();
      let frame = 0, last = 0;
      const tick = (time: number) => {
        const dt = last ? Math.min(0.05, (time - last) / 1000) : 1 / 60;
        last = time;
        const max = scroll.scrollHeight - scroll.clientHeight;
        const to = max > 0 ? Math.min(1, scroll.scrollTop / max) : 0;
        // The paintings follow the scroll, they are not thrown by it: eased, and never faster than PACE.fastest.
        const want = (to - unfold) * (1 - Math.exp(-dt / PACE.follow));
        const cap = dt / PACE.fastest;
        unfold += Math.max(-cap, Math.min(cap, want));
        if (Math.abs(to - unfold) < 0.0004) unfold = to;
        if (cue.current) cue.current.style.opacity = String(Math.max(0, 1 - unfold * 6));

        const travel = 1 - MOTION.stagger;
        const reach = WATER.reach * H;
        const tether = Math.max(1, WATER.limit * H);
        const slow = Math.exp(-WATER.thick * dt);
        const fade = Math.exp(-6 * dt);
        finger.vx *= fade;
        finger.vy *= fade;
        const force = WATER.push * (WATER.still + (1 - WATER.still) * Math.min(1, Math.hypot(finger.vx, finger.vy) / WATER.fast));
        const sway = (time / 1000) * ((2 * Math.PI) / WATER.sway);

        for (let i = 0; i < els.length; i++) {
          const t = targets[i];
          const d = drifts[i];
          // Each painting's own share of the unfold, after its wait.
          const e = Math.min(1, Math.max(0, (unfold - t.delay) / travel));
          if (e >= 1) {
            els[i].style.transform = "";
            continue;
          }
          const left = 1 - soften(e);
          const s = 1 + (t.s - 1) * left;
          let dx = (W / 2 + t.ox - t.tx) * left;
          let dy = (H / 2 + t.oy - t.ty) * left;
          const calm = 1 - e;
          if (finger.on) {
            // From the pointer to the nearest point of the painting: touching is felt the most.
            const X = t.tx + dx + d.x * calm;
            const Y = t.ty + dy + d.y * calm;
            const hw = (t.w * s) / 2, hh = (t.h * s) / 2;
            const gap = Math.hypot(
              finger.x - Math.min(X + hw, Math.max(X - hw, finger.x)),
              finger.y - Math.min(Y + hh, Math.max(Y - hh, finger.y)),
            );
            const feel = Math.exp(-((gap / reach) ** 2)) * calm;
            const away = Math.hypot(X - finger.x, Y - finger.y) || 1;
            d.vx += ((finger.vx - d.vx) * WATER.drag + ((X - finger.x) / away) * force) * feel * dt;
            d.vy += ((finger.vy - d.vy) * WATER.drag + ((Y - finger.y) / away) * force) * feel * dt;
          }
          d.vx = (d.vx - d.x * WATER.home * dt) * slow;
          d.vy = (d.vy - d.y * WATER.home * dt) * slow;
          d.x += d.vx * dt;
          d.y += d.vy * dt;
          // The mooring's length.
          const far = Math.hypot(d.x, d.y);
          if (far > tether) {
            d.x *= tether / far;
            d.y *= tether / far;
          }
          dx += (d.x + WATER.bob * Math.sin(sway + d.phase)) * calm;
          dy += (d.y + WATER.bob * Math.cos(sway * 0.83 + d.phase * 1.7)) * calm;
          els[i].style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${s.toFixed(4)})`;
        }
        frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
      const resized = new ResizeObserver(measure);
      resized.observe(scroll);
      return () => {
        cancelAnimationFrame(frame);
        resized.disconnect();
      };
    };

    const stop = whileVisible(scroll, run);
    return () => {
      stop();
      scroll.removeEventListener("pointermove", move);
      scroll.removeEventListener("pointerleave", out);
    };
  }, []);

  return (
    <div ref={scroller} className="fx-scroll fx-pile" tabIndex={0} aria-label="The pile: scroll inside to deal the blocks into the grid">
      <div className="fx-run">
        <div ref={stage} className="fx-pin">
          <div ref={grid} className="fx-pile-grid">
            {tiles.map((t, i) => (
              <span key={i} className="fx-tile" style={{ "--a": t.a, background: t.color } as React.CSSProperties} />
            ))}
          </div>
          <div ref={cue} className="fx-cue" aria-hidden="true">
            <span>Scroll in here ↓</span>
          </div>
        </div>
      </div>
    </div>
  );
}
