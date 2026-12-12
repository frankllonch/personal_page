"use client";

import ScrambledText from "@/components/wierdtext";

/** Where the choice is kept between visits. White (light) is the default and is never stored; only "black" is. */
export const TSHIRT_KEY = "tshirt";

/**
 * Black tshirt / white tshirt: the dark/light switch. The label names the
 * tshirt you'd change into; the outline is hollow, so in the top bar's difference
 * blend it is filled by the page itself, black or white. Which label shows is
 * decided in CSS (`.when-dark` / `.when-light` in globals.css), so the server
 * render is right whichever tshirt the visitor wore last time.
 */
export default function ThemeToggle() {
  const swap = () => {
    const root = document.documentElement;
    const white = root.dataset.theme !== "light";
    if (white) root.dataset.theme = "light";
    else delete root.dataset.theme;
    try {
      if (white) localStorage.removeItem(TSHIRT_KEY);
      else localStorage.setItem(TSHIRT_KEY, "black");
    } catch {}
  };

  return (
    <button type="button" onClick={swap} className="flex items-center gap-2 cursor-pointer bg-transparent border-0 p-0">
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" className="shrink-0">
        <path
          d="M8.5 3.5 3 6.5l2 4.2 2.2-1V20.5h9.6V9.7l2.2 1 2-4.2-5.5-3a3.5 3.5 0 0 1-7 0Z"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      </svg>
      <span className="when-dark">
        <span className="sr-only">Dark mode on. Switch to the white tshirt</span>
        <span aria-hidden="true" className="hidden sm:block">
          <ScrambledText radius={20} duration={0.4} speed={0.5} scrambleChars="*">
            White tshirt
          </ScrambledText>
        </span>
      </span>
      <span className="when-light">
        <span className="sr-only">Light mode on. Switch to the black tshirt</span>
        <span aria-hidden="true" className="hidden sm:block">
          <ScrambledText radius={20} duration={0.4} speed={0.5} scrambleChars="*">
            Black tshirt
          </ScrambledText>
        </span>
      </span>
    </button>
  );
}
