"use client";

import { useEffect, useRef, useState } from "react";

/** The six workbooks the client had. `flags` are the cells the audit marks, out of 12. */
const SOURCES = [
  { name: "Lighting", from: "Colombia", flags: [2, 7] },
  { name: "Lighting", from: "Morocco", flags: [5, 10] },
  { name: "Lighting", from: "Spain", flags: [1] },
  { name: "Decor", from: "Colombia", flags: [4, 9] },
  { name: "Decor", from: "Morocco", flags: [0, 6, 11] },
  { name: "Decor", from: "Spain", flags: [8] },
] as const;

const SHEETS = ["Parameters", "Control", "Lighting", "Decor", "Product cards", "Components", "Bill of materials"] as const;

/** One lamp at 240 € retail, through the five levels. VAT is 21%. */
const RETAIL = 240;
const LISTS = [
  { name: "Retail", rule: "VAT included", factor: 1 },
  { name: "Retail, no VAT", rule: "÷ 1.21", factor: 1 / 1.21 },
  { name: "Decorators", rule: "− 20%", factor: 0.8 / 1.21 },
  { name: "Contract", rule: "− 30%", factor: 0.7 / 1.21 },
  { name: "Shops", rule: "− 50%", factor: 0.5 / 1.21 },
] as const;

const STEPS = [
  {
    label: "Read",
    line: "Six workbooks in",
    points: [
      "Lighting and decor, made in Colombia, Morocco and Spain: one workbook each, grown over years.",
      "A script reads every sheet into plain tables. The originals are never touched, and a checksum proves it.",
    ],
  },
  {
    label: "Audit",
    line: "What does not add up",
    points: [
      "Every formula is recalculated and every product compared across the files.",
      "30 points came out: volumes ten times too big, swapped columns, broken links, one price in two versions.",
    ],
  },
  {
    label: "Ask",
    line: "The owner decides",
    points: [
      "A 27 page document shows each point with the real cells, what we propose, and one question.",
      "One call answers them. Every answer is saved in a decisions file that the code reads.",
    ],
  },
  {
    label: "Unify",
    line: "One Excel",
    points: [
      "Products, components and the bill of materials in one workbook. Change what a component costs and every lamp that uses it follows.",
      "A Control sheet counts every problem and has to read 0. Products under the margin the owner wants show in red.",
    ],
  },
  {
    label: "Price",
    line: "Five levels from one",
    points: [
      "The owner writes one retail price per product. VAT and the three discounts are parameters on the first sheet.",
      "Retail, retail without VAT, decorators, contract and shops are worked out from there.",
    ],
  },
  {
    label: "Lay out",
    line: "A real price list",
    points: [
      "Sections in catalogue order, one card per product with its photo, sizes and description, in Spanish and English.",
      "Whatever is missing is listed with the sheet and the row where it goes.",
    ],
  },
  {
    label: "Save",
    line: "PDF or Excel",
    points: [
      "Three clicks: choose the Excel, choose the list, save. It runs in the browser, offline.",
      "The logic is written twice, in the page and in Python, and a test fails if the two ever disagree.",
    ],
  },
] as const;

const UNIFY = 3;
const PRICE = 4;
const LAYOUT = 5;
const SAVE = 6;

function Wires({ n, lit, side }: { n: number; lit: boolean; side: "in" | "out" }) {
  return (
    <svg className="tflow-wires" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" data-lit={lit || undefined}>
      {Array.from({ length: n }, (_, i) => {
        const y = ((i + 0.5) / n) * 100;
        const d = side === "in" ? `M0,${y} C55,${y} 45,50 100,50` : `M0,50 C55,50 45,${y} 100,${y}`;
        return <path key={i} d={d} vectorEffect="non-scaling-stroke" />;
      })}
    </svg>
  );
}

/**
 * Tariff Generator only: the project as one picture. Six workbooks on the
 * left, the single Excel in the middle, five price lists on the right. The
 * steps underneath light the picture up from left to right; it plays by
 * itself until someone picks a step.
 */
export default function TariffFlow() {
  const root = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  const [auto, setAuto] = useState(true);

  useEffect(() => {
    const el = root.current;
    if (!el || !auto) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer = 0;
    const io = new IntersectionObserver(([e]) => {
      window.clearInterval(timer);
      if (e.isIntersecting) timer = window.setInterval(() => setStep((s) => (s + 1) % STEPS.length), 2800);
    });
    io.observe(el);
    return () => {
      window.clearInterval(timer);
      io.disconnect();
    };
  }, [auto]);

  const pick = (i: number) => {
    setAuto(false);
    setStep(i);
  };
  const current = STEPS[step];
  const cell = step === 0 ? undefined : step === 1 ? "bad" : step === 2 ? "wait" : "ok";

  return (
    <div ref={root} className="tflow">
      <div className="tflow-map">
        <div className="tflow-col">
          {SOURCES.map((s) => (
            <div key={s.name + s.from} className="tflow-tile" data-dim={step >= UNIFY || undefined}>
              <span className="tflow-grid" aria-hidden="true">
                {Array.from({ length: 12 }, (_, k) => (
                  <i key={k} data-flag={(s.flags as readonly number[]).includes(k) ? cell : undefined} />
                ))}
              </span>
              <span>
                <span className="block font-bold leading-tight">{s.name}</span>
                <span className="label soft">{s.from}</span>
              </span>
            </div>
          ))}
        </div>

        <Wires n={SOURCES.length} lit={step >= UNIFY} side="in" />

        <div className="tflow-book" data-lit={step >= UNIFY || undefined}>
          <span className="label soft">One Excel</span>
          <span className="tflow-zero">{step >= UNIFY ? "0" : step === 0 ? "?" : "30"}</span>
          <span className="label">{step >= UNIFY ? "Problems on the Control sheet" : step === 0 ? "Nobody has checked yet" : step === 1 ? "Points found" : "Questions for the owner"}</span>
          <span className="tflow-tabs">
            {SHEETS.map((t) => (
              <span key={t}>{t}</span>
            ))}
          </span>
        </div>

        <Wires n={LISTS.length} lit={step >= PRICE} side="out" />

        <div className="tflow-col tflow-out">
          {LISTS.map((l) => (
            <div key={l.name} className="tflow-tile tflow-list" data-dim={step < PRICE || undefined} data-lit={step >= PRICE || undefined}>
              <span>
                <span className="block font-bold leading-tight">{l.name}</span>
                <span className="label soft">{l.rule}</span>
              </span>
              <span className="text-right">
                <span className="tflow-price">{step >= PRICE ? `${(RETAIL * l.factor).toFixed(2)} €` : "—"}</span>
                <span className="label soft block">{step >= SAVE ? "PDF · XLSX" : step >= LAYOUT ? "ES · EN · Photo" : " "}</span>
              </span>
            </div>
          ))}
        </div>
      </div>
      <p className="label soft mt-3">The prices on the right are one example lamp at {RETAIL} € retail.</p>

      <div className="tflow-steps" role="tablist" aria-label="Steps">
        {STEPS.map((s, i) => (
          <button key={s.label} type="button" role="tab" aria-selected={i === step} className="tflow-step" data-active={i === step || undefined} data-done={i < step || undefined} onClick={() => pick(i)}>
            <span className="label soft">{String(i + 1).padStart(2, "0")}</span>
            <span className="tflow-step-label">{s.label}</span>
            <span className="label soft">{s.line}</span>
          </button>
        ))}
      </div>
      <div className="tflow-panel" role="tabpanel">
        <span className="tflow-panel-title">{current.label}</span>
        {current.points.map((p) => (
          <p key={p} className="text-[15px] leading-snug">
            {p}
          </p>
        ))}
      </div>
    </div>
  );
}
