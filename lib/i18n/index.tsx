"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { getContent, LANGS, type Content, type Lang } from "./content";

export { LANGS, type Lang };

const KEY = "lang";

const Ctx = createContext<{ lang: Lang; setLang: (l: Lang) => void }>({ lang: "en", setLang: () => {} });

/**
 * The page language. English is what the server renders; a choice made with
 * the toggle is kept in localStorage and applied on the next visit.
 */
export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");

  useEffect(() => {
    const saved = localStorage.getItem(KEY);
    if (saved && (LANGS as readonly string[]).includes(saved)) setLangState(saved as Lang);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    localStorage.setItem(KEY, l);
  }, []);

  return <Ctx.Provider value={{ lang, setLang }}>{children}</Ctx.Provider>;
}

export function useLang() {
  return useContext(Ctx);
}

/** Everything the home page says, in the current language. */
export function useContent(): Content {
  return getContent(useContext(Ctx).lang);
}
