"use client";

import { useState } from "react";

type Tone = "agent" | "code" | "bad" | "person";

interface Step {
  who: string;
  text: string;
  tone: Tone;
}

interface Version {
  tab: string;
  name: string;
  summary: string;
  steps: readonly Step[];
  whyTitle: string;
  why: readonly string[];
}

const VERSIONS: readonly Version[] = [
  {
    tab: "Version 1",
    name: "Six agents vote on every price",
    summary:
      "Every 10 product lines went to the model six times, each time with a slice of the supplier's catalogue. If four of the six answers agreed, that price was accepted.",
    steps: [
      { who: "Code", text: "Cut the ERP list into batches of 10 lines, add a slice of the catalogue", tone: "code" },
      { who: "Agent × 6", text: "Six separate runs each read the slice and answer a price per line", tone: "agent" },
      { who: "Vote", text: "4 of 6 agree: accepted. Less: unsure", tone: "code" },
      { who: "ERP", text: "The price the models agreed on is the price written", tone: "bad" },
    ],
    whyTitle: "Why I dropped it",
    why: [
      "The model was the one reading the price. A confident wrong number had nothing between it and the ERP, and a wrong price that slips in quietly is the failure the client feared most.",
      "The right row was often not in the slice of catalogue it was given, so the model had to guess from what it had.",
      "Six runs of the same model on the same text are not six witnesses. Agreement looked like confidence without being proof.",
      "When I measured it, plain exact rules already matched 70 to 92% of each supplier's lines with no model at all.",
    ],
  },
  {
    tab: "Version 2",
    name: "The agent writes the recipe, code cooks",
    summary:
      "The agent never answers a price. It writes a recipe: a short Python reader made for one supplier's file that says where each price is printed. Code checks the recipe, runs it and reads every price itself.",
    steps: [
      { who: "Agent", text: "Opens the new file and a sample of ERP lines in a sandboxed workshop", tone: "agent" },
      { who: "Agent", text: "Writes the recipe, runs the one test command it is allowed, fixes it, runs it again", tone: "agent" },
      { who: "Code", text: "Checks the recipe's code, stores it by fingerprint, runs it locked: no keys, no network, time limits", tone: "code" },
      { who: "Code", text: "Reads every price from the exact cell the recipe points to. One wrong row fails the file", tone: "code" },
      { who: "Person", text: "Confirms a few sample lines. The recipe is saved for next year", tone: "person" },
    ],
    whyTitle: "What it changed",
    why: [
      "No price can come from a model. The agent's output is code that points at cells, and the tool does the reading.",
      "Same file in, same prices out, every time. A recipe can be read, tested and compared like any other code.",
      "The agent works once per new file layout, not on every line every year. Next year's run needs no model.",
      "When a supplier changes its layout, the agent adapts last year's recipe and the same checks run again.",
    ],
  },
];

/** What the agent writes, reduced. Same shape as a real recipe; made-up sheet and columns. */
const RECIPE = `def read(path):
    sheet = workbook(path)["Prices"]
    for n, row in enumerate(sheet.rows(start=2), 2):
        if price(row[3]) is None:
            continue
        yield {
            "key": clean(row[0]),
            "cell": f"Prices!D{n}",   # where it is printed
            "design": clean(row[1]),
        }                             # never the price itself`;

const TONE: Record<Tone, string> = {
  agent: "text-(--accent)",
  code: "",
  bad: "text-(--tone-bad)",
  person: "text-(--tone-wait)",
};

/** Six made-up answers for one line: four agree, two do not. */
const VOTES = ["26.10", "26.10", "24.50", "26.10", "—", "26.10"];

/**
 * Tariff to ERP only: the design decision the project turns on, as a switch
 * between the two versions. Text is from the project's own decision log.
 */
export default function AgentShift() {
  const [v, setV] = useState(1);
  const version = VERSIONS[v];

  return (
    <div className="border border-line">
      <div className="grid grid-cols-2 border-b border-line" role="tablist">
        {VERSIONS.map((x, i) => (
          <button
            key={x.tab}
            type="button"
            role="tab"
            aria-selected={i === v}
            onClick={() => setV(i)}
            className={`p-4 sm:p-6 text-left border-line ${i === 0 ? "border-r" : ""} ${i === v ? "bg-[color-mix(in_srgb,var(--accent)_14%,transparent)]" : "hover:bg-[color-mix(in_srgb,var(--accent)_6%,transparent)]"}`}
          >
            <span className={`label ${i === v ? "text-(--accent)" : "soft"}`}>{x.tab}</span>
            <span className="mt-2 block font-bold tracking-tight leading-[1.05] text-[clamp(1.05rem,2.2vw,1.6rem)]">{x.name}</span>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <div className="p-4 sm:p-8 lg:border-r border-line">
          <p className="text-[15px] sm:text-[17px] leading-snug max-w-2xl">{version.summary}</p>

          <ol className="mt-8 border-t border-line">
            {version.steps.map((s, k) => (
              <li key={k} className="grid grid-cols-[6.5rem_minmax(0,1fr)] sm:grid-cols-[8rem_minmax(0,1fr)] gap-3 py-3 border-b border-line">
                <span className={`label ${TONE[s.tone]}`}>{s.who}</span>
                <span className="text-[15px] leading-snug">{s.text}</span>
              </li>
            ))}
          </ol>

          {v === 0 ? (
            <div className="mt-8">
              <div className="label soft">One line, six answers (made-up values)</div>
              <div className="mt-3 grid grid-cols-6 border-t border-l border-line max-w-md">
                {VOTES.map((x, k) => (
                  <div
                    key={k}
                    className={`p-2 text-center text-sm font-bold border-r border-b border-line ${x === "26.10" ? "" : "text-(--tone-muted)"}`}
                  >
                    {x}
                  </div>
                ))}
              </div>
              <p className="mt-3 label soft">
                4 of 6 agree, so 26.10 goes to the ERP. <span className="text-(--tone-bad)">Nobody checked the cell.</span>
              </p>
            </div>
          ) : (
            <div className="mt-8">
              <div className="label soft">A recipe, simplified</div>
              <pre className="mt-3 p-4 border border-line overflow-x-auto text-[12.5px] sm:text-[13px] leading-relaxed">
                <code>{RECIPE}</code>
              </pre>
            </div>
          )}
        </div>

        <div className="p-4 sm:p-8 border-t lg:border-t-0 border-line">
          <div className={`label ${v === 0 ? "text-(--tone-bad)" : "text-(--accent)"}`}>{version.whyTitle}</div>
          <ul className="mt-4">
            {version.why.map((w) => (
              <li key={w} className="py-3 border-b border-line last:border-b-0 text-[15px] leading-snug">
                {w}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
