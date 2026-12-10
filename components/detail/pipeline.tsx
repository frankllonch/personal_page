"use client";

import { useEffect, useRef, useState } from "react";
import type { PipelineBlock } from "@/lib/details/types";

interface Pt {
  x: number;
  y: number;
}

interface Dot {
  /** Index of the node it left; nodes are [in, ...stages, out]. */
  seg: number;
  t: number;
  speed: number;
  /** Sideways offset from the line, -1..1. */
  off: number;
  wait: number;
  /** Past the last stage anything leaves at: it will reach the end. */
  through: boolean;
  /** Set when the dot is leaving the flow, towards an exit chip. */
  exit: string | null;
  bad: boolean;
}

const SPAWN_PER_S = 42;
const SPREAD = 16;
const REST_MS = 3500;

/**
 * A live flow. Stages are plain HTML in a grid (a row on wide screens, a
 * column on narrow ones); a canvas over them moves dots along whatever
 * positions the stages ended up in, so the layout is the only source of truth.
 * A dot is white until its fate is known, then takes the colour of that fate:
 * the project's accent if it will reach the end, amber while it waits on
 * someone, grey or red when it leaves.
 */
export default function Pipeline({ block }: { block: PipelineBlock }) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [active, setActive] = useState(0);
  const n = block.stages.length;

  useEffect(() => {
    const root = wrap.current;
    const cv = canvas.current;
    if (!root || !cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Colours come from the page's variables, resolved by a probe so the canvas
    // gets plain rgb, and read again when the tshirt changes.
    const probe = document.createElement("i");
    probe.hidden = true;
    root.appendChild(probe);
    const tone = (name: string) => {
      probe.style.color = `var(${name})`;
      return getComputedStyle(probe).color;
    };
    let GO = "", WAIT = "", BAD = "", MUTED = "", INK = "", LINE = "";
    const readTones = () => {
      GO = tone("--accent");
      WAIT = tone("--tone-wait");
      BAD = tone("--tone-bad");
      MUTED = tone("--tone-muted");
      INK = tone("--color-ink");
      LINE = tone("--color-line");
    };
    readTones();
    const themeWatch = new MutationObserver(() => {
      readTones();
      if (still) draw();
    });
    themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    const lastExit = block.stages.reduce((last, st, i) => (st.exits?.length ? i : last), -1);

    let nodes: Pt[] = [];
    let exits = new Map<string, Pt>();
    let w = 0;
    let h = 0;

    const centre = (el: Element, base: DOMRect): Pt => {
      const r = el.getBoundingClientRect();
      return { x: r.left - base.left + r.width / 2, y: r.top - base.top + r.height / 2 };
    };

    const measure = () => {
      const base = root.getBoundingClientRect();
      w = base.width;
      h = base.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      nodes = Array.from(root.querySelectorAll("[data-track]")).map((el) => centre(el, base));
      exits = new Map(
        Array.from(root.querySelectorAll<HTMLElement>("[data-exit]")).map((el) => [el.dataset.exit as string, centre(el, base)]),
      );
    };

    let dots: Dot[] = [];
    let spawned = 0;
    let spawnAcc = 0;
    let rest = 0;
    const counts = new Map<string, number>();

    const bump = (key: string) => {
      const v = (counts.get(key) ?? 0) + 1;
      counts.set(key, v);
      const el = root.querySelector(`[data-count="${key}"]`);
      if (el) el.textContent = String(v);
    };

    const reset = () => {
      dots = [];
      spawned = 0;
      spawnAcc = 0;
      rest = 0;
      counts.clear();
      root.querySelectorAll("[data-count]").forEach((el) => (el.textContent = "0"));
    };

    /** A dot has reached stage `s` (0-based): count it, then send it on, out, or make it wait. */
    const arrive = (d: Dot, s: number) => {
      bump(`s${s}`);
      const stage = block.stages[s];
      if (stage.pause && Math.random() < stage.pause.share) {
        d.wait = stage.pause.ms * (0.5 + Math.random());
      }
      let r = Math.random();
      for (let j = 0; j < (stage.exits?.length ?? 0); j++) {
        r -= stage.exits![j].share;
        if (r < 0) {
          d.exit = `${s}-${j}`;
          d.bad = stage.exits![j].tone === "bad";
          return;
        }
      }
      if (s >= lastExit) d.through = true;
    };

    const step = (dt: number) => {
      if (spawned < block.total) {
        spawnAcc += (dt / 1000) * SPAWN_PER_S;
        while (spawnAcc >= 1 && spawned < block.total) {
          spawnAcc -= 1;
          spawned += 1;
          dots.push({ seg: 0, t: 0, speed: 0.7 + Math.random() * 0.5, off: Math.random() * 2 - 1, wait: 0, through: false, exit: null, bad: false });
        }
      } else if (dots.length === 0) {
        rest += dt;
        if (rest > REST_MS && !still) reset();
        return;
      }

      dots = dots.filter((d) => {
        if (d.wait > 0) {
          d.wait -= dt;
          return true;
        }
        d.t += (dt / 1000) * d.speed * (d.exit ? 1.6 : 1);
        if (d.t < 1) return true;
        if (d.exit) {
          bump(`x${d.exit}`);
          return false;
        }
        d.seg += 1;
        d.t = 0;
        if (d.seg > n) {
          bump("out");
          return false;
        }
        arrive(d, d.seg - 1);
        return true;
      });
    };

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      if (nodes.length < n + 2) return;

      ctx.strokeStyle = LINE;
      ctx.lineWidth = 1;
      ctx.beginPath();
      nodes.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      ctx.stroke();

      for (const d of dots) {
        const a = nodes[d.seg];
        const b = d.exit ? exits.get(d.exit) : nodes[d.seg + 1];
        if (!a || !b) continue;
        const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        // Sideways spread is widest mid-flight and closes at both ends.
        const side = d.off * SPREAD * Math.sin(Math.PI * d.t) * (d.exit ? 0.3 : 1);
        let x = a.x + (b.x - a.x) * d.t + (-(b.y - a.y) / len) * side;
        let y = a.y + (b.y - a.y) * d.t + ((b.x - a.x) / len) * side;
        if (d.wait > 0) {
          // Waiting dots queue around their stage.
          x = a.x + d.off * 14;
          y = a.y + (d.speed - 0.95) * 44;
        }
        ctx.beginPath();
        ctx.arc(x, y, 2.4, 0, Math.PI * 2);
        ctx.fillStyle = d.wait > 0 ? WAIT : d.exit ? (d.bad ? BAD : MUTED) : d.through ? GO : INK;
        ctx.fill();
      }
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(root);

    if (still) {
      // No motion: play the run to its end at once and show the totals.
      for (let i = 0; i < 4000 && (spawned < block.total || dots.length); i++) step(50);
      draw();
      return () => {
        ro.disconnect();
        themeWatch.disconnect();
        probe.remove();
      };
    }

    let raf = 0;
    let last = 0;
    let visible = false;
    const frame = (now: number) => {
      const dt = Math.min(now - (last || now), 50);
      last = now;
      step(dt);
      draw();
      if (visible) raf = requestAnimationFrame(frame);
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      cancelAnimationFrame(raf);
      last = 0;
      if (visible) raf = requestAnimationFrame(frame);
    });
    io.observe(root);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      themeWatch.disconnect();
      probe.remove();
    };
  }, [block, n]);

  const stage = block.stages[active];
  const exits = block.stages.flatMap((s) => s.exits ?? []);

  return (
    <div>
      <div ref={wrap} className="pipe" style={{ "--pipe-n": n } as React.CSSProperties}>
        <div className="pipe-node pipe-end">
          <div data-track className="pipe-track" />
          <div className="pipe-body">
            <div className="label soft">In</div>
            <div className="pipe-io">
              {block.inputs.map((i) => (
                <span key={i}>{i}</span>
              ))}
            </div>
          </div>
        </div>

        {block.stages.map((s, i) => (
          <div key={s.label} className="pipe-node" data-active={i === active || undefined}>
            <div data-track className="pipe-track" />
            <button
              type="button"
              className="pipe-body pipe-stage"
              aria-pressed={i === active}
              onClick={() => setActive(i)}
              onMouseEnter={() => setActive(i)}
            >
              <span className="flex items-baseline justify-between label soft">
                <span>{String(i + 1).padStart(2, "0")}</span>
                <span data-count={`s${i}`}>0</span>
              </span>
              <span className="pipe-label">{s.label}</span>
              <span className="block text-[13px] leading-snug soft">{s.line}</span>
              <span className="pipe-inline">
                {s.points.map((p) => (
                  <span key={p} className="block mt-2 text-[14px] leading-snug">
                    {p}
                  </span>
                ))}
              </span>
            </button>
            <div className="pipe-exits">
              {s.exits?.map((x, j) => (
                <div key={x.label} className="pipe-exit">
                  <span data-exit={`${i}-${j}`} data-tone={x.tone} className="pipe-exit-dot" />
                  <span className="label soft">{x.label}</span>
                  <span className="label ml-auto" data-count={`x${i}-${j}`}>
                    0
                  </span>
                </div>
              ))}
            </div>
          </div>
        ))}

        <div className="pipe-node pipe-end">
          <div data-track className="pipe-track" />
          <div className="pipe-body">
            <div className="label soft">Written</div>
            <div className="pipe-io">
              <span data-count="out" className="pipe-out">
                0
              </span>
              <span>{block.output}</span>
            </div>
          </div>
        </div>

        <canvas ref={canvas} aria-hidden="true" className="pipe-canvas" />
      </div>

      {/* Wide screens read the selected stage here; narrow ones read it inside the stage. */}
      <div className="pipe-panel">
        <div className="label soft">
          {String(active + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}
        </div>
        <div className="font-bold text-2xl tracking-tight">{stage.label}</div>
        {stage.points.map((p) => (
          <p key={p} className="text-[15px] leading-snug">
            {p}
          </p>
        ))}
      </div>
      <p className="pipe-legend label soft">
        <span>
          <i style={{ background: "var(--accent)" }} />
          Reaches the {block.output}
        </span>
        {block.stages.some((s) => s.pause) && (
          <span>
            <i style={{ background: "var(--tone-wait)" }} />
            Waiting on a person
          </span>
        )}
        {exits.some((x) => !x.tone) && (
          <span>
            <i style={{ background: "var(--tone-muted)" }} />
            {exits.filter((x) => !x.tone).map((x) => x.label).join(", ")}
          </span>
        )}
        {exits.some((x) => x.tone) && (
          <span>
            <i style={{ background: "var(--tone-bad)" }} />
            {exits.filter((x) => x.tone).map((x) => x.label).join(", ")}
          </span>
        )}
        <span className="ml-auto">
          Simulated run of {block.total} {block.unit}, on a loop
        </span>
      </p>
    </div>
  );
}
