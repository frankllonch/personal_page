"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import "./useless.css";
import { useContent } from "@/lib/i18n";

/** What a running window tells the thing inside it. */
export type WindowState = {
  /** Grown over the page. */
  expanded: boolean;
  /** On screen in a visible tab: anything that draws or fetches should stop when false. */
  visible: boolean;
  /** Same as pressing Esc on the page, for content that swallows the key (an iframe). */
  escape: () => void;
};

/**
 * A box in the hairline grid that is also a window. Asleep it is a still
 * picture with a Start button, so nothing heavy loads until someone asks.
 * Started, it runs in place; the arrows grow it over the page and shrink it
 * back without restarting it, because only its CSS position changes.
 *
 * Wheel and drag inside a running window belong to the window (zooming a map,
 * orbiting a camera), which would trap anyone scrolling past. So a small
 * window only takes them after a click, and gives them back on Esc, on a
 * click elsewhere, or when it leaves the screen.
 */
export default function UselessWindow({
  index,
  title,
  line,
  thumb,
  children,
}: {
  index: string;
  title: string;
  line: string;
  thumb: string;
  children: (state: WindowState) => ReactNode;
}) {
  const t = useContent().ui.useless;
  const box = useRef<HTMLDivElement>(null);
  const [running, setRunning] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [engaged, setEngaged] = useState(false);
  const [visible, setVisible] = useState(true);

  const escape = useCallback(() => {
    setExpanded((wasExpanded) => {
      if (!wasExpanded) setEngaged(false);
      return false;
    });
  }, []);

  // On screen and in a visible tab?
  useEffect(() => {
    if (!running) return;
    let onScreen = true;
    const update = () => setVisible(onScreen && !document.hidden);
    const io = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      if (!onScreen) setEngaged(false);
      update();
    });
    io.observe(box.current!);
    document.addEventListener("visibilitychange", update);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, [running]);

  // Esc and clicks elsewhere let go of the window.
  useEffect(() => {
    if (!running) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && escape();
    const onDown = (e: PointerEvent) => {
      if (!box.current!.contains(e.target as Node)) setEngaged(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [running, escape]);

  // The page behind an expanded window does not scroll.
  useEffect(() => {
    if (!expanded) return;
    const root = document.documentElement;
    const before = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = before;
    };
  }, [expanded]);

  const stop = () => {
    setRunning(false);
    setExpanded(false);
    setEngaged(false);
  };

  return (
    <div ref={box} className="box useless-box">
      {expanded && <div className="useless-backdrop" onClick={() => setExpanded(false)} />}
      <div className={`useless-win${expanded ? " is-expanded" : ""}`} role={expanded ? "dialog" : undefined} aria-label={title}>
        <header className="useless-bar">
          <h3 className="flex items-baseline gap-3 min-w-0">
            <span className="label soft">{index}</span>
            <span className="font-bold text-lg sm:text-xl tracking-tight truncate">{title}</span>
          </h3>
          {running && (
            <div className="flex items-center">
              <button
                type="button"
                className="useless-ctl"
                onClick={() => setExpanded(!expanded)}
                aria-label={expanded ? t.shrink : t.expand}
              >
                <Arrows inward={expanded} />
              </button>
              <button type="button" className="useless-ctl" onClick={stop} aria-label={t.close}>
                <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                  <path d="M3 3l10 10M13 3L3 13" />
                </svg>
              </button>
            </div>
          )}
        </header>

        <div className="useless-stage">
          {running ? (
            <>
              {children({ expanded, visible, escape })}
              {!expanded && !engaged && (
                <button type="button" className="useless-guard" onClick={() => setEngaged(true)}>
                  <span className="label">{t.clickToPlay}</span>
                </button>
              )}
            </>
          ) : (
            <>
              <Image src={thumb} alt="" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
              <div className="useless-idle">
                <p className="text-[15px] leading-snug max-w-[34ch]">{line}</p>
                <button
                  type="button"
                  className="useless-start label"
                  onClick={() => {
                    setRunning(true);
                    setEngaged(true);
                  }}
                >
                  {t.start}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/** Two arrows on a diagonal: pointing out to expand, pointing in to shrink. */
function Arrows({ inward }: { inward: boolean }) {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      {inward ? (
        <path d="M14 2L9.5 6.5M9.5 2.5v4h4M2 14l4.5-4.5M6.5 13.5v-4h-4" />
      ) : (
        <path d="M9.5 6.5L14 2M10 2h4v4M6.5 9.5L2 14M6 14H2v-4" />
      )}
    </svg>
  );
}
