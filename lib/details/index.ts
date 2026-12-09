import type { ProjectDetail } from "./types";
import { tariffToErp } from "./tariff-to-erp";
import { oceanEcostructures } from "./ocean-ecostructures";

/** Every project that has a detail page, in the order "next" walks them. */
export const details: readonly ProjectDetail[] = [tariffToErp, oceanEcostructures];

export function getDetail(slug: string): ProjectDetail | undefined {
  return details.find((d) => d.slug === slug);
}

export function hasDetail(slug: string): boolean {
  return details.some((d) => d.slug === slug);
}
