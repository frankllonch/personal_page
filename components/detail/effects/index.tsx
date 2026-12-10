import type { ReactNode } from "react";
import Ball from "./ball";
import Current from "./current";
import Density from "./density";
import More from "./more";
import Name from "./name";
import Pile from "./pile";
import { Roll, Sweep } from "./roll";
import Scramble from "./scramble";
import Tilt from "./tilt";
import Typed from "./typed";

interface Effect {
  name: string;
  /** What to do, with a mouse and with a finger. */
  hint: readonly [mouse: string, touch: string];
  /** How it is done, in one line. */
  how: string;
  wide?: boolean;
  /** The whole row, and a shorter window. */
  bar?: boolean;
  demo: ReactNode;
}

const EFFECTS: readonly Effect[] = [
  {
    name: "The menu switchover",
    hint: ["Click another page", "Tap another page"],
    how: "The page you are on hangs from the top of the window as a block of colour, its name knocked out in white. Leaving lifts the block away and the next page drops its own, in a colour drawn fresh from the list.",
    bar: true,
    demo: <Current />,
  },
  {
    name: "The pile",
    hint: ["Scroll inside, push them around", "Scroll inside"],
    how: "The grid is the real layout. The pile is one transform per tile that the scroll eases to nothing, never faster than 1.2 seconds however hard you scroll. While they wait, they float.",
    wide: true,
    demo: <Pile />,
  },
  {
    name: "The ball",
    hint: ["Move, hover a word, click", "Drag and tap"],
    how: "The pointer is a white disc in difference blend, so it is always the negative of what is under it. A click sends a wave round its outline, eight springs settling.",
    demo: <Ball />,
  },
  {
    name: "Letter roll",
    hint: ["Hover a word", "Tap a word"],
    how: "Each letter is drawn twice, one in place and one held below. Hover swaps them, 85 ms apart, and the way out runs in reverse. No script.",
    demo: <Roll />,
  },
  {
    name: "Scramble",
    hint: ["Run the pointer along a word", "Drag along a word"],
    how: "Only the letters within 55 pixels of the pointer churn, thinning out towards the edge. Each letter keeps its measured width so nothing shifts.",
    demo: <Scramble />,
  },
  {
    name: "The sweep",
    hint: ["Hover, then hover again", "Tap, then tap another"],
    how: "A block slides in under the word and out the far side. Its colour is drawn fresh each time from the colours people gave the artist, never the same twice running.",
    demo: <Sweep />,
  },
  {
    name: "Written by the scroll",
    hint: ["Scroll inside, then back up", "Scroll inside, then back up"],
    how: "The page stands still while you scroll through empty height. Each word owns a slice of it, so the sentence ends exactly where the scroll does.",
    wide: true,
    demo: <Typed />,
  },
  {
    name: "Tilt",
    hint: ["Move over the painting", "Drag over the painting"],
    how: "Six degrees at most, towards the pointer, on a follow of a tenth of a second. Leaving hands it back to a slow settle.",
    demo: <Tilt />,
  },
  {
    name: "The pointer is the caption",
    hint: ["Move over the blocks", "Touch a block"],
    how: "Over a painting the arrow steps aside and the title and year are drawn where it was, in the negative, so they read on any colour.",
    demo: <Name />,
  },
  {
    name: "Read more, written in",
    hint: ["Press Read more", "Tap Read more"],
    how: "What you have read stays put. The rest arrives a word at a time, capped at three seconds for any length.",
    demo: <More />,
  },
  {
    name: "Density",
    hint: ["Press 24, 60 or 154", "Tap 24, 60 or 154"],
    how: "One variable, the row height, changes. Every tile's old and new place is measured and it travels between them in half a second.",
    demo: <Density />,
  },
];

/**
 * Claudia Valsells only: the site's details, each in a window of its own
 * paper that visitors can try. Stand-in colour blocks, no artwork.
 */
export default function EffectsGrid() {
  return (
    <div className="fx-grid">
      {EFFECTS.map((fx, i) => (
        <article key={fx.name} className={fx.bar ? "fx-cell fx-row" : fx.wide ? "fx-cell fx-wide" : "fx-cell"}>
          <div className="fx-stage">{fx.demo}</div>
          <div className="fx-cap">
            <div className="flex items-baseline justify-between gap-4 label">
              <span className="soft">{String(i + 1).padStart(2, "0")}</span>
              <span className="text-(--accent-hi) text-right">
                <span className="fx-mouse">{fx.hint[0]}</span>
                <span className="fx-touch">{fx.hint[1]}</span>
              </span>
            </div>
            <h3 className="mt-3 font-bold tracking-tight text-xl sm:text-2xl">{fx.name}</h3>
            <p className="mt-2 text-[15px] leading-snug soft max-w-[52ch]">{fx.how}</p>
          </div>
        </article>
      ))}
    </div>
  );
}
