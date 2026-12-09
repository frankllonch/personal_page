"use client";

import { useState } from "react";

/** Annual value per lever, site and scenario, in euros: table C.1 of the thesis. */
const SCENARIOS = ["Conservative", "Central", "Optimistic"] as const;

const SITES = [
  { name: "Port", kind: "Commercial port", units: 55, benthic: 3.37 },
  { name: "Marina 1", kind: "Mid-size marina", units: 23, benthic: 3.34 },
  { name: "Marina 2", kind: "Small marina", units: 16, benthic: 3.67 },
] as const;

const LEVERS: readonly { name: string; values: readonly (readonly number[])[] }[] = [
  { name: "Reputation", values: [[250000, 1250000, 3500000], [25000, 125000, 350000], [7000, 30000, 70000]] },
  { name: "Green procurement", values: [[50000, 250000, 1000000], [10000, 50000, 200000], [2000, 10000, 40000]] },
  { name: "Sustainable finance", values: [[7500, 60000, 180000], [750, 6000, 18000], [75, 600, 1800]] },
  { name: "ESG reporting", values: [[15000, 40000, 80000], [3000, 8000, 15000], [500, 1500, 3000]] },
  { name: "Nature credits", values: [[927, 3708, 11125], [384, 1537, 4611], [294, 1175, 3525]] },
];

const total = (site: number, sc: number) => LEVERS.reduce((sum, l) => sum + l.values[site][sc], 0);

function eur(v: number) {
  if (v >= 1e6) return `€${(v / 1e6).toFixed(2)}M`;
  if (v >= 1e4) return `€${Math.round(v / 1e3)}k`;
  if (v >= 1e3) return `€${(v / 1e3).toFixed(1)}k`;
  return `€${Math.round(v)}`;
}

function Picker({ options, value, onChange, label }: { options: readonly string[]; value: number; onChange: (i: number) => void; label: string }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o, i) => (
        <button key={o} type="button" aria-pressed={i === value} className={`demo-btn !py-2 text-sm ${i === value ? "is-on" : ""}`} onClick={() => onChange(i)}>
          {o}
        </button>
      ))}
    </div>
  );
}

/**
 * Ocean Ecostructures only: the dashboard reduced to its idea. Pick a site
 * and a scenario; the five levers, the total and the index follow.
 */
export default function LeverExplorer() {
  const [site, setSite] = useState(0);
  const [sc, setSc] = useState(1);
  const sum = total(site, sc);
  const index = sum / total(0, sc);
  const s = SITES[site];

  return (
    <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] border border-line">
      <div className="p-4 sm:p-8">
        <div className="flex flex-wrap gap-x-10 gap-y-4">
          <div>
            <div className="label soft mb-2">Site</div>
            <Picker label="Site" options={SITES.map((x) => x.name)} value={site} onChange={setSite} />
          </div>
          <div>
            <div className="label soft mb-2">Scenario</div>
            <Picker label="Scenario" options={SCENARIOS} value={sc} onChange={setSc} />
          </div>
        </div>
        <ul className="mt-8 space-y-4">
          {LEVERS.map((l) => {
            const v = l.values[site][sc];
            const share = v / sum;
            return (
              <li key={l.name}>
                <div className="flex items-baseline justify-between gap-4">
                  <span className="font-bold">{l.name}</span>
                  <span className="tabular-nums">
                    {eur(v)} <span className="label soft ml-2">{share < 0.01 ? "<1" : Math.round(share * 100)}%</span>
                  </span>
                </div>
                <div className="mt-1.5 h-2 bg-white/10">
                  <div className="lever-bar h-full bg-(--accent)" style={{ width: `${Math.max(share * 100, 0.6)}%` }} />
                </div>
              </li>
            );
          })}
        </ul>
        <p className="mt-6 label soft">Reputation carries most of it. Nature credits, the lever everyone talks about, barely show.</p>
      </div>
      <dl className="border-t md:border-t-0 md:border-l border-line">
        {[
          { k: `${s.name}, ${s.kind.toLowerCase()}`, v: `${s.units} units` },
          { k: "Total per year", v: eur(sum), big: true },
          { k: "Per reef unit", v: eur(sum / s.units) },
          { k: "Relative index, 0 to 1", v: index.toFixed(2) },
        ].map((row) => (
          <div key={row.k} className="p-4 border-b border-line last:border-b-0">
            <dt className="label soft">{row.k}</dt>
            <dd className={`mt-1 font-black tracking-tighter leading-none tabular-nums ${row.big ? "text-(--accent) text-[clamp(2.4rem,5vw,4rem)]" : "text-2xl sm:text-3xl"}`}>{row.v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** The headline result: ecological condition is level across sites, value per unit is not. */
export function ReefGap() {
  const perUnit = SITES.map((s, i) => total(i, 1) / s.units);
  const top = Math.max(...perUnit);
  return (
    <div className="boxes grid-cols-1 md:grid-cols-3">
      {SITES.map((s, i) => (
        <div key={s.name} className="box !min-h-0">
          <div className="flex items-baseline justify-between">
            <span className="font-bold text-xl">{s.name}</span>
            <span className="label soft">{s.units} units</span>
          </div>
          <div className="mt-6 label soft">Reef condition, out of 5</div>
          <div className="mt-1 flex items-center gap-3">
            <div className="h-2 flex-1 bg-white/10">
              <div className="h-full bg-white" style={{ width: `${(s.benthic / 5) * 100}%` }} />
            </div>
            <span className="w-16 text-right font-bold tabular-nums">{s.benthic.toFixed(2)}</span>
          </div>
          <div className="mt-5 label soft">Value per unit, per year</div>
          <div className="mt-1 flex items-center gap-3">
            <div className="h-2 flex-1 bg-white/10">
              <div className="h-full bg-(--accent)" style={{ width: `${(perUnit[i] / top) * 100}%` }} />
            </div>
            <span className="w-16 text-right font-bold tabular-nums text-(--accent)">{eur(perUnit[i])}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
