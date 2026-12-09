import type { ProjectDetail } from "./types";

/**
 * Tariff Generator, built as e-kro for Let's Pause. The copy speaks as e-kro
 * ("we"). The client is named with permission; the owner is not, and the
 * products in the demo are invented.
 */
export const tariffGenerator: ProjectDetail = {
  slug: "tariff-generator",
  title: "Tariff Generator",
  accent: "#C96A35",
  kicker: "Case study  ·  2026  ·  Client work by e-kro",
  pitch:
    "Let's Pause makes lamps by hand and kept their costs and prices in six spreadsheets that no longer agreed. We checked every number, put them in one Excel, and built a page that turns that Excel into five price lists, in Spanish and English, with photos. A new price is now one cell, and every list is right a minute later.",
  facts: [
    { label: "For", value: "Let's Pause, handmade lighting and decor" },
    { label: "They got", value: "One Excel, one page, one folder of photos" },
    { label: "Built with", value: "Excel, JavaScript, Python" },
    { label: "By", value: "e-kro, built with Alejandro Martínez Ronda", href: "https://alejandromartinezronda.com/" },
  ],
  blocks: [
    {
      type: "stats",
      stats: [
        { value: "6 → 1", label: "Spreadsheets, now a single Excel" },
        { value: "5", label: "Price lists from that one file" },
        { value: "30", label: "Errors and open questions found in the old files" },
        { value: "3", label: "Clicks from the Excel to a finished PDF" },
        { value: "0", label: "Things to install" },
      ],
    },
    {
      type: "custom",
      component: "tariff-flow",
      title: "How it works",
      note: "Six files in, five price lists out. Tap a step.",
    },
    {
      type: "custom",
      component: "tariff-demo",
      title: "Try it",
      note: "Invented products, the real logic. Change a price.",
    },
    {
      type: "layers",
      title: "What they got",
      note: "Drag to turn it.",
      layers: [
        { label: "Price lists", note: "Five levels, two languages, as PDF or Excel.", pattern: "rows" },
        { label: "The page", note: "One file. Double click, no internet, nothing to install.", pattern: "cross" },
        { label: "Photos", note: "A folder, one picture per product, found by name.", pattern: "dots" },
        { label: "Control sheet", note: "Counts every problem in the Excel. It has to read 0.", pattern: "diag" },
        { label: "The Excel", note: "Theirs. Yellow cells to write in, grey ones locked.", pattern: "grid" },
        { label: "A short guide", note: "A few pages with screenshots, written for the owner.", pattern: "solid" },
      ],
    },
  ],
  ask: "Do your prices live in spreadsheets that stopped agreeing with each other? We like that kind of problem.",
};
