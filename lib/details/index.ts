import type { ProjectDetail } from "./types";
import { tablesParser } from "./tables-parser";

/** Every project that has a detail page, in the order "next" walks them. */
export const details: readonly ProjectDetail[] = [tablesParser];

export function getDetail(slug: string): ProjectDetail | undefined {
  return details.find((d) => d.slug === slug);
}

export function hasDetail(slug: string): boolean {
  return details.some((d) => d.slug === slug);
}
