/**
 * A project's detail page is data: a hero and a list of blocks, drawn in
 * order by `app/projects/[slug]/page.tsx`. To add a page, write one file in
 * this folder and register it in `index.ts`; nothing else changes.
 */

interface BlockBase {
  /** Heading on the hairline. */
  title: string;
  /** One sentence under the heading. Optional, and short. */
  note?: string;
  /** Shut behind its heading until clicked. */
  collapsible?: boolean;
}

/** Big numbers in a row of boxes. */
export interface StatsBlock {
  type: "stats";
  stats: readonly { value: string; label: string }[];
}

export interface PipelineStage {
  /** One word, shown big. */
  label: string;
  /** A few words under the label. */
  line: string;
  /** Shown when the stage is selected. */
  points: readonly string[];
  /** Where items leave the flow here. `share` is of the items that arrive; `bad` draws the exit in red instead of grey. */
  exits?: readonly { label: string; share: number; tone?: "bad" }[];
  /** A share of the items waits here (a human, a queue) before moving on. */
  pause?: { share: number; ms: number };
}

/** A live flow: items enter, pass every stage, some leave on the way. */
export interface PipelineBlock extends BlockBase {
  type: "pipeline";
  /** What comes in, e.g. file formats. */
  inputs: readonly string[];
  /** What the survivors become. */
  output: string;
  /** How many items one run sends through, and what one item is. */
  total: number;
  unit: string;
  stages: readonly PipelineStage[];
}

export type LayerPattern = "grid" | "rows" | "dots" | "diag" | "cross" | "solid";

/** An exploded stack of planes, drag to turn. Top of the list is the top plane. */
export interface LayersBlock extends BlockBase {
  type: "layers";
  layers: readonly { label: string; note: string; pattern: LayerPattern }[];
}

/** A centre, its branches, their leaves. */
export interface MindmapBlock extends BlockBase {
  type: "mindmap";
  center: string;
  branches: readonly { label: string; leaves: readonly string[] }[];
}

/** A component written for one project. Register it in `components/detail/blocks.tsx`. */
export interface CustomBlock extends BlockBase {
  type: "custom";
  component: "review-demo" | "agent-shift" | "tariff-flow" | "tariff-demo" | "lever-explorer" | "reef-gap" | "effects-grid" | "whalfred-map" | "whalfred-chat" | "whalfred-talk";
}

export type Block = StatsBlock | PipelineBlock | LayersBlock | MindmapBlock | CustomBlock;

export interface ProjectDetail {
  /** Same slug as the project's box in `lib/projects.ts`. */
  slug: string;
  title: string;
  /** The project's one colour: title, numbers, buttons, whatever reaches the end of a pipeline. */
  accent: string;
  /** Small line above the title. */
  kicker: string;
  /** The one paragraph. What it is and why anyone should care. */
  pitch: string;
  /** `href` turns the value into a link out. */
  facts: readonly { label: string; value: string; href?: string }[];
  blocks: readonly Block[];
  /** Facts beside the title and pitch, and every section folded shut: the page opens as a list of its sections. */
  compact?: boolean;
  /** The closing line above the email. */
  ask: string;
}
