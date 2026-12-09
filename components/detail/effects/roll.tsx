"use client";

import { nextHue } from "./shared";

const MENU = ["Color Chart", "Commissioned", "Exhibitions", "Artwork", "About"] as const;

/** A word cut into letters, each drawn twice by the stylesheet: one in place, one held just below. */
function Letters({ text }: { text: string }) {
  const chars = [...text];
  const n = chars.filter((c) => c.trim()).length;
  let i = 0;
  return (
    <>
      <span aria-hidden="true" style={{ "--n": n } as React.CSSProperties}>
        {chars.map((c, k) =>
          c.trim() ? (
            <span key={k} className="fx-roll" data-ch={c} style={{ "--i": i++ } as React.CSSProperties}>
              {c}
            </span>
          ) : (
            c
          ),
        )}
      </span>
      <span className="sr-only">{text}</span>
    </>
  );
}

/**
 * The menu's hover: the letters roll upward in place, one after the next,
 * and roll back in the other order when the pointer leaves. All CSS.
 */
export function Roll() {
  return (
    <ul className="fx-menu">
      {MENU.map((word) => (
        <li key={word}>
          <button type="button" className="fx-word" data-roll>
            <Letters text={word} />
          </button>
        </li>
      ))}
    </ul>
  );
}

/**
 * The bar's sweep: a block slides in under the word and out the far side,
 * the letters knocked out of it, in a new colour from the list every time.
 */
export function Sweep() {
  const paint = (e: React.SyntheticEvent<HTMLElement>) => e.currentTarget.style.setProperty("--fx-paint", nextHue());
  return (
    <ul className="fx-menu">
      {MENU.map((word) => (
        <li key={word}>
          <button type="button" className="fx-word fx-sweep" onPointerEnter={paint} onFocus={paint}>
            {word}
          </button>
        </li>
      ))}
    </ul>
  );
}
