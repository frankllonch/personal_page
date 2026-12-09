import type { ProjectDetail } from "./types";
import { tariffToErp } from "./tariff-to-erp";
import { tariffGenerator } from "./tariff-generator";
import { oceanEcostructures } from "./ocean-ecostructures";
import { claudiaValsells } from "./claudia-valsells";

/** Every project that has a detail page, in the order "next" walks them. */
export const details: readonly ProjectDetail[] = [tariffToErp, tariffGenerator, claudiaValsells, oceanEcostructures];

export function getDetail(slug: string): ProjectDetail | undefined {
  return details.find((d) => d.slug === slug);
}

export function hasDetail(slug: string): boolean {
  return details.some((d) => d.slug === slug);
}
