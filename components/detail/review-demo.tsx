"use client";

import { useState } from "react";

/** Made-up lines, but each shows a case the real tool raises. */
const QUESTIONS = [
  { name: "Plain linen, 280 cm", ref: "REF 1204", now: 24.5, next: 26.1, why: "Price changed" },
  { name: "Striped velvet", ref: "REF 3381", now: 41.0, next: 58.9, why: "Suspicious: more than 40% up" },
  { name: "Floral wallpaper", ref: "REF 7710", now: 32.0, next: 33.6, why: "Same code, different design name" },
] as const;

const eur = (v: number) => `${v.toFixed(2)} €`;

/**
 * Tables Parser only: the review screen, reduced to its idea. One doubtful
 * line per screen, two buttons, and a summary before anything is written.
 */
export default function ReviewDemo() {
  const [answers, setAnswers] = useState<boolean[]>([]);
  const i = answers.length;
  const done = i >= QUESTIONS.length;
  const q = QUESTIONS[Math.min(i, QUESTIONS.length - 1)];
  const delta = ((q.next - q.now) / q.now) * 100;

  return (
    <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] border border-line">
      <div className="p-4 sm:p-8 min-h-[21rem] flex flex-col">
        {done ? (
          <>
            <div className="label soft">Summary</div>
            <p className="mt-6 font-bold tracking-tight leading-[1.05] text-[clamp(1.6rem,3.4vw,2.8rem)]">
              {answers.filter(Boolean).length} to write, {answers.filter((a) => !a).length} left as they are.
            </p>
            <p className="mt-3 text-[15px] soft">Nothing has touched the ERP yet. That takes a rehearsal and one more click.</p>
            <button type="button" className="demo-btn mt-auto self-start" onClick={() => setAnswers([])}>
              Again
            </button>
          </>
        ) : (
          <>
            <div className="flex items-baseline justify-between label soft">
              <span>
                Question {i + 1} of {QUESTIONS.length}
              </span>
              <span>{q.ref}</span>
            </div>
            <p className="mt-6 font-bold tracking-tight leading-[1.05] text-[clamp(1.6rem,3.4vw,2.8rem)]">{q.name}</p>
            <p className="mt-4 flex flex-wrap items-baseline gap-x-4 gap-y-1 text-xl sm:text-2xl">
              <span className="soft line-through">{eur(q.now)}</span>
              <span aria-hidden="true">→</span>
              <span className="font-bold">{eur(q.next)}</span>
              <span className="label">+{delta.toFixed(1)}%</span>
            </p>
            <p className="mt-3 label soft">{q.why}</p>
            <div className="mt-auto pt-8 grid grid-cols-2 gap-3 max-w-md">
              <button type="button" className="demo-btn" onClick={() => setAnswers([...answers, true])}>
                Yes, update
              </button>
              <button type="button" className="demo-btn" onClick={() => setAnswers([...answers, false])}>
                No, keep
              </button>
            </div>
          </>
        )}
      </div>
      <ol className="border-t md:border-t-0 md:border-l border-line">
        {QUESTIONS.map((x, k) => (
          <li key={x.ref} className="flex items-baseline justify-between gap-4 p-4 border-b border-line last:border-b-0">
            <span className={k === i ? "font-bold" : "soft"}>{x.name}</span>
            <span className="label">{k < i ? (answers[k] ? "Yes" : "No") : k === i ? "Asking" : "Waiting"}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
