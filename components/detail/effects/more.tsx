"use client";

import { useEffect, useRef, useState } from "react";
import { reducedMotion } from "./shared";

const TEASER = "Claudia paints colour and writes about it at length. A long text is offered cut,";
const REST =
  "and Read more does not swap one block for another. The words you have already read stand exactly where they were, and the rest step in one at a time, the way the Color Chart’s statement is written. A text of four hundred words types several words a beat, so nothing takes longer than three seconds. Read less takes them away again, last word first.";

/** One word's beat, and the longest the whole writing may take, ms. */
const WORD_MS = 18;
const MAX_MS = 3000;

/** "Read more" writes the rest of the text in, word by word, with "Read less" last. */
export default function More() {
  const rest = REST.split(" ");
  const [open, setOpen] = useState(false);
  const [written, setWritten] = useState(0);
  const timer = useRef(0);

  useEffect(() => () => window.clearInterval(timer.current), []);

  const toggle = () => {
    window.clearInterval(timer.current);
    const from = written;
    const to = open ? 0 : rest.length;
    setOpen(!open);
    if (reducedMotion()) {
      setWritten(to);
      return;
    }
    const total = Math.min(MAX_MS, Math.abs(to - from) * WORD_MS * (open ? 0.5 : 4));
    const start = performance.now();
    timer.current = window.setInterval(() => {
      const t = Math.min(1, (performance.now() - start) / total);
      setWritten(from + Math.round(t * (to - from)));
      if (t >= 1) window.clearInterval(timer.current);
    }, 16);
  };

  const done = open ? written === rest.length : written === 0;
  return (
    <div className="fx-more">
      <p>
        {TEASER} {rest.slice(0, written).join(" ")}
        {done && (
          <>
            {" "}
            <button type="button" className="fx-more-btn" onClick={toggle} aria-expanded={open}>
              {open ? "Read less" : "Read more"}
            </button>
          </>
        )}
      </p>
    </div>
  );
}
