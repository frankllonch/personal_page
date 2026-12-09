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
      note: "Ten of them, running here. The colour blocks stand in for paintings.",
    },
    {
      type: "pipeline",
      title: "Behind it",
      note: "She publishes as she always has. Tap a stage.",
      inputs: ["WordPress"],
      output: "site",
      total: 273,
      unit: "paintings",
      stages: [
        {
          label: "Extract",
          line: "Read the CMS",
          points: [
            "A crawler follows the WordPress sitemaps and turns every page into typed data.",
            "Claudia changes nothing: new title, images, text, Publish.",
          ],
        },
        {
          label: "Crop",
          line: "Find the canvas",
          points: [
            "Most covers are photographs of a canvas on a white wall. The wall colour is sampled and the painting cut out.",
            "A crop must match the catalogued size within 6% or it is thrown away. A wrong crop is worse than none.",
          ],
        },
        {
          label: "Render",
          line: "Every size once",
          points: [
            "AVIF, WebP and JPEG at 400, 800 and 1600 pixels.",
            "Only what is new is rendered, so a new painting costs seconds.",
          ],
        },
        {
          label: "Build",
          line: "Plain pages",
          points: [
            "Every route becomes static HTML with one stylesheet and one script.",
            "Nothing to hydrate, nothing to keep patched.",
          ],
        },
        {
          label: "Publish",
          line: "Fast everywhere",
          points: [
            "Only the newest paintings load before the scroll is let go. The rest arrive as you near them.",
            "The one moving part is a small form handler for orders, deployed on its own.",
          ],
        },
      ],
    },
  ],
  ask: "Are you an artist, a studio or a gallery and want a site that moves like this? Write to me.",
};
