import type { ProjectDetail } from "./types";

/**
 * Tariff to ERP (the TableTool project, once "Tables Parser"). Client work: no client, supplier or product
 * names here, and the run in the pipeline is a simulation, not their data.
 */
export const tariffToErp: ProjectDetail = {
  slug: "tariff-to-erp",
  title: "Tariff to ERP",
  accent: "#C8FF3D",
  kicker: "Case study  ·  2025 — 2026  ·  Client work",
  pitch:
    "Every year each supplier sends a new price list, and every one looks different. An AI agent writes a reader for each new layout and fixes it on its own. Plain code runs that reader, matches 15,000 price lines by exact rules, asks a person when it is not sure, and writes to the ERP with an undo button. The agent never decides a price.",
  facts: [
    { label: "For", value: "A retailer with 15,000 supplier prices in Odoo" },
    { label: "Reads", value: "PDF, Excel, CSV and price grids" },
    { label: "Built with", value: "Python, Odoo API, Claude agents" },
    { label: "Role", value: "Design and build, end to end" },
  ],
  blocks: [
    {
      type: "stats",
      stats: [
        { value: "15,132", label: "Supplier price lines in the ERP" },
        { value: "1,885", label: "Prices brought up to date automatically" },
        { value: "220 h", label: "Of manual work saved, going by what each product took to update before" },
        { value: "92%", label: "Best supplier, matched with no human" },
        { value: "0", label: "Prices decided by an AI" },
      ],
    },
    {
      type: "custom",
      component: "agent-shift",
      title: "Why the agent writes recipes, not prices",
      note: "The decision the whole project turns on. Switch between the two versions.",
    },
    {
      type: "pipeline",
      title: "The pipeline",
      note: "A simulated run. Tap a stage to see what it does.",
      inputs: ["PDF", "XLSX", "CSV"],
      output: "ERP",
      total: 600,
      unit: "price lines",
      stages: [
        {
          label: "Read",
          line: "Any format in",
          points: [
            "Each supplier has a reading profile: where the table is, which column is the price.",
            "A new format? An agent writes a recipe for it: a short reader that points at the cell where each price is printed.",
            "The recipe runs locked away, and the tool reads every price from the cell itself. A recipe can never write a price.",
          ],
        },
        {
          label: "Check",
          line: "Is the file sane",
          points: [
            "Row count, unique codes, every price above zero, a tariff date that makes sense.",
            "One failed check stops the run before anything is written.",
          ],
        },
        {
          label: "Match",
          line: "Line to tariff row",
          points: [
            "Three exact tiers: product code, then number range, then design name.",
            "Colour and width narrow it down. No fuzzy guessing.",
          ],
          exits: [{ label: "Not in tariff", share: 0.12 }],
        },
        {
          label: "Decide",
          line: "A verdict per line",
          points: [
            "Same price as before: nothing to do.",
            "Clear change: approved. Anything odd: a question for a person.",
          ],
          exits: [{ label: "No change", share: 0.38 }],
        },
        {
          label: "Review",
          line: "A person answers",
          points: [
            "Only the doubtful lines stop here, one question per screen.",
            "Yes or no. No spreadsheet skills needed.",
          ],
          pause: { share: 0.3, ms: 2200 },
          exits: [{ label: "Answered no", share: 0.05, tone: "bad" }],
        },
        {
          label: "Prove",
          line: "Dry run first",
          points: [
            "The whole change is rehearsed against the ERP and must create zero new records.",
            "Any broken rule and the import is not produced at all.",
          ],
        },
        {
          label: "Write",
          line: "With a way back",
          points: [
            "Every write is journaled before it is sent and read back after.",
            "One button restores every price, without touching anyone else's edits.",
          ],
        },
      ],
    },
    {
      type: "custom",
      component: "review-demo",
      title: "The human part",
      note: "This is all the reviewer ever sees. Try it.",
    },
    {
      type: "layers",
      title: "What it is made of",
      note: "Drag to turn it.",
      layers: [
        { label: "Price lists", note: "Whatever the supplier sends, as it arrives.", pattern: "grid" },
        { label: "Agent workshop", note: "Where Claude writes, tests and repairs a recipe for a new layout. Sandboxed.", pattern: "cross" },
        { label: "Reading profiles", note: "One small file per supplier, and the checked recipe that reads theirs.", pattern: "rows" },
        { label: "Matching engine", note: "Exact rules, the same answer every time.", pattern: "dots" },
        { label: "Safety gates", note: "Checks before, a rehearsal during, a journal after.", pattern: "diag" },
        { label: "Step screens", note: "Six screens, one action each, for a non-technical user.", pattern: "grid" },
        { label: "ERP", note: "Odoo, updated through its API.", pattern: "solid" },
      ],
    },
    {
      type: "mindmap",
      title: "The whole thing on one map",
      center: "Tariff to ERP",
      branches: [
        { label: "Reads", leaves: ["PDF tables", "Excel sheets", "CSV exports", "Price grids"] },
        { label: "Matches", leaves: ["Product code", "Number range", "Design name", "Colour and width"] },
        { label: "Decides", leaves: ["Approve", "Ask a person", "No change", "Block"] },
        { label: "Protects", leaves: ["File checks", "Dry run", "Write journal", "One click undo"] },
        { label: "Agent does", leaves: ["Writes a recipe per layout", "Tests and fixes it alone", "Adapts it next year", "Never a price"] },
        { label: "Writes", leaves: ["Purchase price", "Discount", "Retail price", "Start and end dates"] },
      ],
    },
  ],
  ask: "Does someone in your company retype price lists, invoices or PDFs by hand? That is the kind of problem I like.",
};
