"use client";

import { useEffect, useRef, useState } from "react";
import { nextHue } from "./shared";

/** Placeholder names: the effect is the block, not the sections. */
const MENU = ["Lorem", "Ipsum", "Dolor", "Sit", "Amet", "Consectetur", "Adipiscing", "Elit", "Sed", "Tempor"] as const;
/** How long the old block takes to lift away, as `fx-swatch-lift` runs it. */
const LIFT_MS = 340;

/**
 * The page you are on, as a block of colour hanging from the top of the
 * window with the name knocked out of it. Going somewhere else lifts it
 * away; the next page drops its own, in another colour from the list.
 */
export default function Current() {
  const [at, setAt] = useState(2);
  const [leaving, setLeaving] = useState(-1);
  const [paint, setPaint] = useState("#82ad7b");
  const timer = useRef(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const go = (i: number) => {
    if (i === at || leaving >= 0) return;
    // The page being left gives its block up first; the one arrived at then draws a new colour.
    setLeaving(at);
    timer.current = window.setTimeout(() => {
      setLeaving(-1);
      setAt(i);
      setPaint(nextHue());
    }, LIFT_MS);
  };

  return (
    <div className="fx-current" style={{ "--fx-paint": paint } as React.CSSProperties}>
      <nav className="fx-bar" aria-label="Demo menu">
        {MENU.map((word, i) => (
          <button
            key={word}
            type="button"
            className={i === leaving ? "is-leaving" : undefined}
            aria-current={i === at ? "page" : undefined}
            onClick={() => go(i)}
          >
            {word}
          </button>
        ))}
      </nav>
      <p key={at} className="fx-current-page">
        {MENU[at]}
      </p>
    </div>
  );
}
