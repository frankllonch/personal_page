"use client";

import dynamic from "next/dynamic";
import UselessWindow from "./window";
import Shader from "./shader";
import { useContent } from "@/lib/i18n";

// The map library is only fetched when someone starts the radar.
const Radar = dynamic(() => import("./radar"), { ssr: false });

/** The two windows of "useless stuff u didnt know u needed". */
export default function UselessStuff() {
  const t = useContent().ui.useless;
  return (
    <div className="boxes grid-cols-1 lg:grid-cols-2">
      <UselessWindow
        index="01"
        title={t.radar.title}
        line={t.radar.line}
        thumb="/useless/radar.webp"
      >
        {(state) => <Radar {...state} />}
      </UselessWindow>
      <UselessWindow
        index="02"
        title={t.shader.title}
        line={t.shader.line}
        thumb="/useless/wavy-shader.webp"
      >
        {(state) => <Shader {...state} />}
      </UselessWindow>
    </div>
  );
}
