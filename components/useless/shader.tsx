"use client";

import { useEffect, useRef, useState } from "react";
import type { WindowState } from "./window";

/** What `public/useless/wavy-shader/main.js` leaves on its window for us. */
type Wavy = { gui: { open: () => void; close: () => void }; setRunning: (on: boolean) => void };

/**
 * The wavy shader experiment, exactly as it is in graphicalexperiments, in an
 * iframe: it is a self-contained page (three.js and lil-gui vendored next to
 * it), so nothing of it reaches the main bundle. The control panel is folded
 * in the small box and open when the window is expanded on a wide screen.
 */
export default function Shader({ expanded, visible, escape }: WindowState) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [wavy, setWavy] = useState<Wavy | null>(null);

  useEffect(() => {
    if (!wavy) return;
    // On a phone the open panel would cover the whole picture, so it stays folded there.
    if (expanded && frame.current!.clientWidth >= 640) wavy.gui.open();
    else wavy.gui.close();
  }, [wavy, expanded]);

  useEffect(() => {
    wavy?.setRunning(visible);
  }, [wavy, visible]);

  return (
    <iframe
      ref={frame}
      src="/useless/wavy-shader/index.html"
      title="Wavy shader"
      className="useless-frame"
      onLoad={() => {
        const win = frame.current!.contentWindow as (Window & { wavy?: Wavy }) | null;
        if (!win?.wavy) return;
        // Keys pressed inside the iframe never reach the page, so pass Esc on.
        win.addEventListener("keydown", (e) => e.key === "Escape" && escape());
        setWavy(win.wavy);
      }}
    />
  );
}
