/**
 * The ball's click: a drop of oil in water, pushed out of round and pulled
 * back by its own skin. Ported from the site's client/ball-oil.ts with the
 * settings it ships with.
 */
const SVG = "http://www.w3.org/2000/svg";
const POINTS = 64;
/** The drawing's room around the ball, in ball radii. */
const REACH = 3;
const MAX_LOBES = 8;

const S = { expand: 0.67, wobble: 0.79, lobes: 8, bounce: 730, settle: 1100, tension: 0.75, stretch: 2.1, stretchMax: 0.05, moveSize: -1, moveWobble: 2 };

/** One way the outline can bend: `k` bumps round the rim (0 is the whole drop swelling). */
type Mode = { k: number; a: number; b: number; va: number; vb: number; ta: number; tb: number };

const COS: number[][] = [];
const SIN: number[][] = [];
for (let k = 0; k <= MAX_LOBES + 1; k++) {
  COS.push(Array.from({ length: POINTS }, (_, i) => Math.cos((k * i * 2 * Math.PI) / POINTS)));
  SIN.push(Array.from({ length: POINTS }, (_, i) => Math.sin((k * i * 2 * Math.PI) / POINTS)));
}

export interface Oil {
  /** A push outward, as a share of the full click. */
  kick(share?: number): void;
  /** The ball's speed in px/ms over the last `ms`, so the drop trails behind itself. */
  drag(vx: number, vy: number, ms: number): void;
  destroy(): void;
}

export function createOil(ball: HTMLElement, dot: HTMLElement): Oil {
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("class", "fx-ball-blob");
  svg.setAttribute("viewBox", `${-REACH} ${-REACH} ${REACH * 2} ${REACH * 2}`);
  const path = document.createElementNS(SVG, "path");
  svg.append(path);
  dot.append(svg);

  const mode = (k: number): Mode => ({ k, a: 0, b: 0, va: 0, vb: 0, ta: 0, tb: 0 });
  const long = mode(2);
  const modes: Mode[] = [mode(0), long, ...Array.from({ length: MAX_LOBES - 1 }, (_, i) => mode(i + 3))];

  /** Radians per ms and decay per ms for a mode: small ripples are quicker and die sooner. */
  const rates = (k: number): [number, number] => {
    const scale = Math.pow(Math.max(k, 2) / 2, S.tension);
    return [Math.min(((2 * Math.PI) / S.bounce) * scale, 1), Math.min((4 / S.settle) * scale, 1)];
  };

  let frame = 0;
  let at = 0;
  let shaken = 0;

  const draw = () => {
    let d = "";
    for (let i = 0; i < POINTS; i++) {
      let r = 1;
      for (const m of modes) r += m.a * COS[m.k][i] + m.b * SIN[m.k][i];
      r = Math.min(Math.max(r, 0.15), REACH - 0.1);
      const angle = (i * 2 * Math.PI) / POINTS;
      d += `${i ? "L" : "M"}${(r * Math.cos(angle)).toFixed(3)} ${(r * Math.sin(angle)).toFixed(3)}`;
    }
    path.setAttribute("d", `${d}Z`);
  };

  const step = (ms: number) => {
    let quickest = 0;
    for (const m of modes) quickest = Math.max(quickest, rates(m.k)[0]);
    const count = Math.min(Math.max(Math.ceil(ms * quickest * 2.5), 1), 60);
    const dt = ms / count;
    for (const m of modes) {
      const [w, c] = rates(m.k);
      for (let i = 0; i < count; i++) {
        m.va += (-w * w * (m.a - m.ta) - 2 * c * m.va) * dt;
        m.vb += (-w * w * (m.b - m.tb) - 2 * c * m.vb) * dt;
        m.a += m.va * dt;
        m.b += m.vb * dt;
      }
    }
  };

  /** How far from round and at rest it still is. */
  const energy = () => {
    let e = 0;
    for (const m of modes) {
      const w = rates(m.k)[0];
      e += Math.abs(m.a) + Math.abs(m.b) + Math.abs(m.ta) + Math.abs(m.tb) + (Math.abs(m.va) + Math.abs(m.vb)) / w;
    }
    return e;
  };

  const rest = () => {
    for (const m of modes) m.a = m.b = m.va = m.vb = m.ta = m.tb = 0;
    frame = 0;
    at = 0;
    ball.classList.remove("is-oil");
  };

  const tick = (time: number) => {
    const ms = at ? Math.min(time - at, 50) : 1000 / 60;
    at = time;
    step(ms);
    const e = energy();
    if (!Number.isFinite(e) || e < 0.004) {
      rest();
      return;
    }
    draw();
    frame = requestAnimationFrame(tick);
  };

  const wake = () => {
    if (frame) return;
    draw();
    ball.classList.add("is-oil");
    frame = requestAnimationFrame(tick);
  };

  return {
    kick(share = 1) {
      if (!share) return;
      for (const m of modes) {
        const w = rates(m.k)[0];
        if (m.k === 0) {
          m.va += S.expand * share * w;
          continue;
        }
        if (m.k > S.lobes + 1) continue;
        const push = S.wobble * Math.abs(share) * (2 / m.k) * w;
        const phase = Math.random() * 2 * Math.PI;
        m.va += push * Math.cos(phase);
        m.vb += push * Math.sin(phase);
      }
      wake();
    },
    drag(vx, vy, ms) {
      if (!Number.isFinite(vx) || !Number.isFinite(vy) || !Number.isFinite(ms)) vx = vy = ms = 0;
      const swell = modes[0];
      const quick = Math.hypot(vx, vy) * 0.15;
      const pull = Math.min(S.stretch * quick, S.stretchMax);
      const size = Math.min(Math.max(S.moveSize * Math.min(quick, 1), -0.8), 1.5);
      const shake = S.moveWobble * Math.min(quick, 1);
      swell.ta = Math.abs(size) < 0.004 ? 0 : size;
      if (pull < 0.004) long.ta = long.tb = 0;
      else {
        const along = 2 * Math.atan2(vy, vx);
        long.ta = pull * Math.cos(along);
        long.tb = pull * Math.sin(along);
      }
      shaken += ms;
      if (shake > 0.004 && shaken > 90) {
        shaken = 0;
        for (const m of modes) {
          if (m.k < 2 || m.k > S.lobes + 1) continue;
          const push = shake * 0.5 * (2 / m.k) * rates(m.k)[0];
          const phase = Math.random() * 2 * Math.PI;
          m.va += push * Math.cos(phase);
          m.vb += push * Math.sin(phase);
        }
      }
      if (pull >= 0.004 || Math.abs(size) >= 0.004 || shake > 0.004) wake();
    },
    destroy() {
      cancelAnimationFrame(frame);
      svg.remove();
      ball.classList.remove("is-oil");
    },
  };
}
