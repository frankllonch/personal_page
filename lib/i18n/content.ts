/**
 * The home page in three languages. English is the source and stays in
 * `lib/data.ts` and `lib/projects.ts`; `ca.ts` and `es.ts` hold only the
 * words, keyed so a missing translation falls back to English.
 */
import { site, works, education, type Entry } from "@/lib/data";
import { projects, type Project } from "@/lib/projects";
import { en, type UI } from "./ui";
import { ca } from "./ca";
import { es } from "./es";

export const LANGS = ["en", "ca", "es"] as const;
export type Lang = (typeof LANGS)[number];

export interface Translation {
  ui: UI;
  statement: string;
  facts: readonly { label: string; value: string }[];
  /** By the English group label. */
  skills: Record<string, { label: string; items?: readonly string[] }>;
  languages: readonly string[];
  /** By the English link label. */
  links: Record<string, string>;
  /** By entry name. */
  entries: Record<string, { role: string; note: string; place?: string }>;
  /** By slug. */
  projects: Record<string, { description: string; title?: string; year?: string }>;
  /** By the English tag. */
  tags: Record<string, string>;
}

export interface Content {
  ui: UI;
  site: {
    name: string;
    signature: string;
    statement: string;
    email: string;
    facts: readonly { label: string; value: string }[];
    skills: readonly { label: string; items: readonly string[] }[];
    languages: readonly string[];
    links: readonly { label: string; href: string; key: string }[];
  };
  works: readonly Entry[];
  education: readonly Entry[];
  projects: readonly Project[];
}

const english: Content = {
  ui: en,
  site: {
    ...site,
    links: site.links.map((l) => ({ ...l, key: l.label })),
  },
  works,
  education,
  projects,
};

function translate(t: Translation): Content {
  const entry = (e: Entry): Entry => ({ ...e, ...t.entries[e.name] });
  return {
    ui: t.ui,
    site: {
      ...english.site,
      statement: t.statement,
      facts: t.facts,
      skills: site.skills.map((g) => ({ label: t.skills[g.label]?.label ?? g.label, items: t.skills[g.label]?.items ?? g.items })),
      languages: t.languages,
      links: english.site.links.map((l) => ({ ...l, label: t.links[l.key] ?? l.label })),
    },
    works: works.map(entry),
    education: education.map(entry),
    projects: projects.map((p) => ({
      ...p,
      ...t.projects[p.slug],
      tags: p.tags.map((tag) => t.tags[tag] ?? tag),
    })),
  };
}

const all: Record<Lang, Content> = { en: english, ca: translate(ca), es: translate(es) };

export function getContent(lang: Lang): Content {
  return all[lang];
}
