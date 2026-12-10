import type { ProjectDetail } from "./types";

/**
 * The Claudia Valsells site (repo: prototype2). She and the designer are named
 * on purpose. The demos use flat colour blocks, never her paintings, and the
 * figures are counted from the site's own dataset.
 */
export const claudiaValsells: ProjectDetail = {
  slug: "claudia-valsells",
  title: "Claudia Valsells",
  accent: "#B01E3C",
  kicker: "Case study  ·  2026  ·  Website for an artist",
  pitch:
    "A painter's whole body of work on one site that moves the way she paints: with care. Every painting gathers in a pile and deals out into a grid as you scroll, the pointer is a ball of negative colour, and no two hovers answer in the same hue. Try all of it below.",
  facts: [
    { label: "For", value: "Claudia Valsells, painter and colourist", href: "https://www.claudiavalsells.com" },
    { label: "Design", value: "Laia Puig", href: "https://laiapuig.cargo.site/" },
    { label: "Built with", value: "TypeScript, CSS, WordPress. No framework" },
    { label: "Role", value: "Front end and motion, from the designer's mockups" },
  ],
  blocks: [
    {
      type: "stats",
      stats: [
        { value: "273", label: "Paintings, every one in the opening grid" },
        { value: "592", label: "Images, each rendered in three sizes and three formats" },
        { value: "244", label: "Paintings cut out of their wall photograph by code" },
        { value: "43", label: "Behaviours, one small module each" },
        { value: "0", label: "Runtime dependencies. The site is files" },
      ],
    },
    {
      type: "custom",
      component: "effects-grid",
      title: "The details, live",
      note: "Eleven of them, running here. The colour blocks stand in for paintings.",
    },
  ],
  ask: "Are you an artist, a studio or a gallery and want a site that moves like this? Write to me.",
};
