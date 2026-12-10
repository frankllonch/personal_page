"use client";

import { LANGS, useContent, useLang } from "@/lib/i18n";

/** EN · CA · ES in the top bar. The current one is white, the others soft. */
export default function LangToggle() {
  const { lang, setLang } = useLang();
  const { ui } = useContent();
  return (
    <div role="group" aria-label={ui.language} className="flex items-center gap-2">
      {LANGS.map((l, i) => (
        <span key={l} className="flex items-center gap-2">
          {i > 0 && <span aria-hidden="true" className="soft">·</span>}
          <button
            type="button"
            onClick={() => setLang(l)}
            aria-pressed={lang === l}
            lang={l}
            className={`label uppercase ${lang === l ? "" : "opacity-50 hover:opacity-100"}`}
          >
            {l}
          </button>
        </span>
      ))}
    </div>
  );
}
