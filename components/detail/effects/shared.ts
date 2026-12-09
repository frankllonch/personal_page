/**
 * What the effect cells share. Every cell is a port of one module of the
 * Claudia Valsells site (src/client/<name>.ts there), cut down to fit a box.
 */

/** A handful of the site's own list: colours people gave to "What's Color?". */
export const HUES = [
  "#b15f60", "#fbc644", "#164f41", "#8d252f", "#e83a41", "#da7f2e", "#5aba9f", "#244e9d", "#006780",
  "#6d69a4", "#ec692b", "#85709d", "#5c7e52", "#008abd", "#2250b3", "#eb7373", "#82ad7b", "#ebad02",
] as const;

/** The site's easing. */
export const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

/** A small seeded generator, so a cell looks the same every time. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let at = -1;
/** Any colour of the list but the one just drawn. */
export function nextHue(): string {
  at = at < 0 ? Math.floor(Math.random() * HUES.length) : (at + 1 + Math.floor(Math.random() * (HUES.length - 1))) % HUES.length;
  return HUES[at];
}

export const reducedMotion = (): boolean =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export interface Block {
  /** Width over height. */
  a: number;
  color: string;
  title: string;
  year: number;
}

/** Stand-ins for paintings: flat colour in a painting's proportions. No artwork is reproduced here. */
export function blocks(count: number, seed = 38): Block[] {
  const rand = seeded(seed * 7919);
  const shapes = [0.72, 0.8, 1, 1, 1.25, 1.4, 0.66, 1.6];
  return Array.from({ length: count }, (_, i) => ({
    a: shapes[Math.floor(rand() * shapes.length)],
    color: HUES[Math.floor(rand() * HUES.length)],
    title: `Colour study ${String(i + 1).padStart(2, "0")}`,
    year: 2026 - Math.floor(rand() * 6),
  }));
}

/** Runs `effect` only while the element is on screen; its cleanup runs when it leaves. */
export function whileVisible(el: Element, effect: () => () => void): () => void {
  let stop: (() => void) | null = null;
  const io = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting && !stop) stop = effect();
    else if (!entry.isIntersecting && stop) {
      stop();
      stop = null;
    }
  });
  io.observe(el);
  return () => {
    io.disconnect();
    stop?.();
  };
}
