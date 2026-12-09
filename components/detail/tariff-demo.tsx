"use client";

import { useState } from "react";

type Shape = "pendant" | "table" | "wall";

/** Invented products. NIDO has no photo and no text, to show what the page says about it. */
const PRODUCTS = [
  { id: "orla-60", card: "orla", name: "ORLA", size: "Ø 60", price: 420 },
  { id: "orla-42", card: "orla", name: "ORLA", size: "Ø 42", price: 310 },
  { id: "tejo-45", card: "tejo", name: "TEJO", size: "Ø 45", price: 280 },
  { id: "brisa-30", card: "brisa", name: "BRISA", size: "Ø 30", price: 190 },
  { id: "nido-25", card: "nido", name: "NIDO", size: "Ø 25", price: 150 },
  { id: "alba-20", card: "alba", name: "ALBA", size: "Ø 20", price: 130 },
] as const;

const CARDS: readonly { id: string; name: string; shape: Shape; section: number; es?: string; en?: string; photo: boolean; row: number }[] = [
  { id: "orla", name: "ORLA", shape: "pendant", section: 0, es: "Fibra natural tejida a mano", en: "Hand woven natural fibre", photo: true, row: 2 },
  { id: "tejo", name: "TEJO", shape: "pendant", section: 0, es: "Hoja de palma trenzada", en: "Braided palm leaf", photo: true, row: 3 },
  { id: "brisa", name: "BRISA", shape: "table", section: 1, es: "Base de madera de olivo", en: "Olive wood base", photo: true, row: 4 },
  { id: "nido", name: "NIDO", shape: "table", section: 1, photo: false, row: 5 },
  { id: "alba", name: "ALBA", shape: "wall", section: 2, es: "Aplique de esparto", en: "Esparto wall lamp", photo: true, row: 6 },
];

const SECTIONS = ["LÁMPARAS SUSPENSIÓN / PENDANT LAMPS", "LÁMPARAS SOBREMESA / TABLE LAMPS", "APLIQUES / WALL LAMPS"] as const;

const VAT = 0.21;
const LEVELS = [
  { name: "Retail", title: "LISTADO PRECIOS PVP / RETAIL PRICE LIST", foot: "Precios con IVA incluido / VAT included", of: (p: number) => p },
  { name: "No VAT", title: "LISTADO PRECIOS PVP SIN IVA / RETAIL PRICE LIST, VAT NOT INCLUDED", foot: "Precios sin IVA / VAT not included", of: (p: number) => p / (1 + VAT) },
  { name: "Decorators", title: "LISTADO PRECIOS DECORADORES / DECORATORS PRICE LIST", foot: "Precios sin IVA / VAT not included", of: (p: number) => (p / (1 + VAT)) * 0.8 },
  { name: "Contract", title: "LISTADO PRECIOS CONTRACT / CONTRACT PRICE LIST", foot: "Precios sin IVA / VAT not included", of: (p: number) => (p / (1 + VAT)) * 0.7 },
  { name: "Shops", title: "LISTADO PRECIOS TIENDAS / SHOPS PRICE LIST", foot: "Precios sin IVA / VAT not included", of: (p: number) => (p / (1 + VAT)) * 0.5 },
] as const;

const eur = (v: number) => `${v.toFixed(2)} €`;

function Lamp({ shape }: { shape: Shape }) {
  return (
    <svg viewBox="0 0 40 40" className="tdemo-photo" aria-hidden="true">
      {shape === "pendant" && <path d="M20 0v12M9 28a11 11 0 0 1 22 0z" />}
      {shape === "table" && <path d="M12 8h16l5 14H7zM20 22v12M13 34h14" />}
      {shape === "wall" && <path d="M4 6v28M4 20h12M16 12h14l-3 16H19z" />}
    </svg>
  );
}

/**
 * Tariff Generator only: the product in miniature. On the left the Excel,
 * where the retail price is the only thing typed; on the right the page that
 * reads it, with the five levels, a tick per product and the list of what is
 * missing. Same sums as the real tool.
 */
export default function TariffDemo() {
  const [prices, setPrices] = useState<Record<string, number>>(() => Object.fromEntries(PRODUCTS.map((p) => [p.id, p.price])));
  const [level, setLevel] = useState(0);
  const [out, setOut] = useState<readonly string[]>([]);
  const lv = LEVELS[level];
  const shown = CARDS.filter((c) => !out.includes(c.id));
  const missing = shown.flatMap((c) => [
    ...(c.photo ? [] : [`${c.name}: no photo. Add it with "Add photo", or save it as ${c.name}.jpg`]),
    ...(c.es ? [] : [`${c.name}: no description. Product cards sheet, row ${c.row}, columns E and F`]),
  ]);
  const toggle = (id: string) => setOut(out.includes(id) ? out.filter((x) => x !== id) : [...out, id]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] border border-line">
      <div className="p-4 sm:p-6 flex flex-col gap-0">
        <div className="flex items-baseline justify-between label soft">
          <span>The Excel</span>
          <span>Lighting sheet</span>
        </div>
        <table className="tdemo-sheet mt-4">
          <thead>
            <tr>
              <th>Product</th>
              <th>Size</th>
              <th>Retail €</th>
            </tr>
          </thead>
          <tbody>
            {PRODUCTS.map((p) => (
              <tr key={p.id}>
                <td>{p.name}</td>
                <td>{p.size}</td>
                <td>
                  <input
                    type="number"
                    min={0}
                    step={10}
                    inputMode="numeric"
                    aria-label={`Retail price of ${p.name} ${p.size}`}
                    value={prices[p.id]}
                    onChange={(e) => setPrices({ ...prices, [p.id]: Math.max(0, Number(e.target.value) || 0) })}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-4 text-[15px] leading-snug soft max-w-[36ch] mb-8">
          The retail price is the only number anyone types. Change one and look at all five lists.
        </p>
      <div className="mt-auto border-t border-line pt-4">
        <div className="flex items-baseline justify-between label">
          <span>What is missing</span>
          <span style={{ color: missing.length ? "var(--tone-wait)" : "var(--accent)" }}>{missing.length}</span>
        </div>
        {missing.length ? (
          <ul className="mt-2 text-[14px] leading-snug soft">
            {missing.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-[14px] soft">Nothing. This list is ready to save.</p>
        )}
        <p className="mt-3 text-[13px] soft">Missing things never block a list: they come out blank. Untick a product to leave it out for one client.</p>
      </div>
      </div>

      <div className="border-t lg:border-t-0 lg:border-l border-line flex flex-col">
        <div className="tdemo-levels" role="tablist" aria-label="Price list">
          {LEVELS.map((l, i) => (
            <button key={l.name} type="button" role="tab" aria-selected={i === level} data-active={i === level || undefined} onClick={() => setLevel(i)}>
              {l.name}
            </button>
          ))}
        </div>
        <div className="p-4 sm:p-6">
          <div className="font-black tracking-tight leading-tight text-lg sm:text-xl">{lv.title}</div>
          {SECTIONS.map((title, s) => {
            const cards = CARDS.filter((c) => c.section === s);
            return (
              <div key={title} className="mt-6">
                <div className="label text-(--accent) border-b border-line pb-1">{title}</div>
                {cards.map((c) => {
                  const off = out.includes(c.id);
                  return (
                    <div key={c.id} className="tdemo-card" data-off={off || undefined}>
                      {c.photo ? <Lamp shape={c.shape} /> : <span className="tdemo-photo tdemo-nophoto label">No photo</span>}
                      <div className="min-w-0">
                        <div className="font-bold leading-tight">{c.name}</div>
                        <div className="text-[13px] leading-snug soft">{c.es ? `${c.es} / ${c.en}` : " "}</div>
                        <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1">
                          {PRODUCTS.filter((p) => p.card === c.id).map((p) => (
                            <span key={p.id} className="tabular-nums">
                              <span className="soft">{p.size}</span> <b>{eur(lv.of(prices[p.id]))}</b>
                            </span>
                          ))}
                        </div>
                      </div>
                      <label className="tdemo-tick label">
                        <input type="checkbox" checked={!off} onChange={() => toggle(c.id)} />
                        <span>{off ? "Left out" : "In this list"}</span>
                      </label>
                    </div>
                  );
                })}
              </div>
            );
          })}
          <div className="mt-4 label soft">{lv.foot}</div>
        </div>
      </div>
    </div>
  );
}
