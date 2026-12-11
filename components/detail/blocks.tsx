import type { ComponentType } from "react";
import Section from "@/components/section";
import Pipeline from "@/components/detail/pipeline";
import Layers from "@/components/detail/layers";
import Mindmap from "@/components/detail/mindmap";
import ReviewDemo from "@/components/detail/review-demo";
import AgentShift from "@/components/detail/agent-shift";
import TariffFlow from "@/components/detail/tariff-flow";
import TariffDemo from "@/components/detail/tariff-demo";
import LeverExplorer, { ReefGap } from "@/components/detail/lever-explorer";
import EffectsGrid from "@/components/detail/effects";
import WhalfredMap from "@/components/detail/whalfred-map";
import WhalfredChat from "@/components/detail/whalfred-chat";
import WhalfredTalk from "@/components/detail/whalfred-talk";
import type { Block, CustomBlock } from "@/lib/details/types";

/** Components written for a single project, by the name its data uses. */
const CUSTOM: Record<CustomBlock["component"], ComponentType> = {
  "review-demo": ReviewDemo,
  "agent-shift": AgentShift,
  "tariff-flow": TariffFlow,
  "tariff-demo": TariffDemo,
  "lever-explorer": LeverExplorer,
  "reef-gap": ReefGap,
  "effects-grid": EffectsGrid,
  "whalfred-map": WhalfredMap,
  "whalfred-chat": WhalfredChat,
  "whalfred-talk": WhalfredTalk,
};

function body(block: Exclude<Block, { type: "stats" }>) {
  switch (block.type) {
    case "pipeline":
      return <Pipeline block={block} />;
    case "layers":
      return <Layers block={block} />;
    case "mindmap":
      return <Mindmap block={block} />;
    case "custom": {
      const Custom = CUSTOM[block.component];
      return <Custom />;
    }
  }
}

/** A detail page's blocks, in order. Stats sit bare; the rest get a numbered section, folded shut until opened (unless it is the only one). */
export default function Blocks({ blocks }: { blocks: readonly Block[] }) {
  let number = 0;
  // A page with a single section opens it: folding the only thing there is hides the page.
  const single = blocks.filter((b) => b.type !== "stats").length === 1;
  return blocks.map((block, i) => {
    if (block.type === "stats") {
      return (
        <div key={i} className="boxes grid-cols-2 md:grid-cols-3 lg:grid-cols-5 mb-14 sm:mb-20">
          {block.stats.map((s) => (
            <div key={s.label} className="box !min-h-0">
              <div className="text-(--accent) font-black tracking-tighter leading-none text-[clamp(2rem,4.4vw,3.8rem)]">{s.value}</div>
              <div className="mt-3 label soft">{s.label}</div>
            </div>
          ))}
        </div>
      );
    }
    number += 1;
    return (
      <Section key={i} id={`part-${number}`} index={String(number).padStart(2, "0")} title={block.title} aside={block.note} collapsible open={single}>
        {body(block)}
      </Section>
    );
  });
}
