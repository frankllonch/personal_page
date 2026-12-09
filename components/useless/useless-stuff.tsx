"use client";

import dynamic from "next/dynamic";
import UselessWindow from "./window";
import Shader from "./shader";

// The map library is only fetched when someone starts the radar.
const Radar = dynamic(() => import("./radar"), { ssr: false });

/** The two windows of "useless stuff u didnt know u needed". */
export default function UselessStuff() {
  return (
    <div className="boxes grid-cols-1 lg:grid-cols-2">
      <UselessWindow
        index="01"
        title="Flight radar"
        line="Which planes are above you right now, where they came from and where they are going. It asks for your location."
        thumb="/useless/radar.webp"
      >
        {(state) => <Radar {...state} />}
      </UselessWindow>
      <UselessWindow
        index="02"
        title="Wavy shader"
        line="A surface of waves to bend, poke and recolour. Drag to orbit, scroll to zoom, click for ripples."
        thumb="/useless/wavy-shader.webp"
      >
        {(state) => <Shader {...state} />}
      </UselessWindow>
    </div>
  );
}
