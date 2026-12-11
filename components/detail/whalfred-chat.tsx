"use client";

import { useState } from "react";

type Outcome = "saved" | "recurring" | "nodate";

/** Worked examples. "Now" is fixed so the dates never drift. */
const NOW = "Monday 2 December 2024, 10:00";

const EXAMPLES: readonly {
  text: string;
  json: readonly [string, string][];
  date?: string;
  outcome: Outcome;
  reply: string;
  due?: string;
}[] = [
  {
    text: "call the dentist tomorrow at 9am",
    json: [
      ["reminder_text", "\"call the dentist\""],
      ["reminder_due_time_human", "\"tomorrow at 9:00 AM\""],
      ["due_time_is_parsable", "true"],
      ["is_recurring_reminder", "false"],
    ],
    date: "2024-12-03 09:00 (Tuesday)",
    outcome: "saved",
    reply: "👍 OK, I'll remind you at 2024-12-03 09:00 (Tuesday)",
    due: "🔔 call the dentist",
  },
  {
    text: "buy ingredients for dinner @ Wednesday at 6pm",
    json: [
      ["reminder_text", "\"buy ingredients for dinner\""],
      ["reminder_due_time_human", "\"Wednesday at 6:00 PM\""],
      ["due_time_is_parsable", "true"],
      ["is_recurring_reminder", "false"],
    ],
    date: "2024-12-04 18:00 (Wednesday)",
    outcome: "saved",
    reply: "👍 OK, I'll remind you at 2024-12-04 18:00 (Wednesday)",
    due: "🔔 buy ingredients for dinner",
  },
  {
    text: "water the plants every Monday",
    json: [
      ["reminder_text", "\"water the plants\""],
      ["reminder_due_time_human", "\"every Monday\""],
      ["due_time_is_parsable", "false"],
      ["is_recurring_reminder", "true"],
    ],
    outcome: "recurring",
    reply: "Repeating reminders are not supported yet. Send it as a single reminder and I'll take it.",
  },
  {
    text: "remember grandma's birthday",
    json: [
      ["reminder_text", "\"remember grandma's birthday\""],
      ["reminder_due_time_human", "\"\""],
      ["due_time_is_parsable", "false"],
      ["is_recurring_reminder", "false"],
    ],
    outcome: "nodate",
    reply: "I could not find a date in that. Try again with a day and a time.",
  },
];

/**
 * Whalfred only: one message, three views of it. The chat on the left, what
 * the model hands back in the middle, what the code decides on the right.
 * Replies are paraphrased, and the examples are fixed, not a live model.
 */
export default function WhalfredChat() {
  const [i, setI] = useState(0);
  const ex = EXAMPLES[i];
  const ok = ex.outcome === "saved";

  return (
    <div className="wfc">
      <div className="wfc-picks" role="tablist" aria-label="Example messages">
        {EXAMPLES.map((e, k) => (
          <button key={e.text} type="button" role="tab" aria-selected={k === i} className="wfc-pick" data-active={k === i || undefined} onClick={() => setI(k)}>
            {e.text}
          </button>
        ))}
      </div>

      <div className="wfc-cols" role="tabpanel">
        <div className="wfc-col">
          <span className="label soft">01 · The chat</span>
          <div className="wfc-chat">
            <p className="wfc-bubble wfc-me">{ex.text}</p>
            <p className="wfc-bubble">{ex.reply}</p>
            {ex.due && (
              <>
                <span className="label soft wfc-later">Later, at that time</span>
                <div className="wfc-bubble">
                  {ex.due}
                  <span className="wfc-buttons">
                    <span>Done</span>
                    <span>Delete</span>
                    <span>Reschedule</span>
                  </span>
                </div>
              </>
            )}
          </div>
        </div>

        <div className="wfc-col">
          <span className="label soft">02 · What the model returns</span>
          <pre className="wfc-json">
            {"{\n"}
            {ex.json.map(([k, v], n) => (
              <span key={k}>
                {"  "}
                <span className="soft">&quot;{k}&quot;:</span> <b>{v}</b>
                {n < ex.json.length - 1 ? ",\n" : "\n"}
              </span>
            ))}
            {"}"}
          </pre>
          <p className="label soft">Temperature zero, JSON only. It never picks the date.</p>
        </div>

        <div className="wfc-col">
          <span className="label soft">03 · What the code decides</span>
          <div className="wfc-verdict" data-tone={ok ? "ok" : ex.outcome === "recurring" ? "bad" : "wait"}>
            <span className="wfc-verdict-big">{ok ? "Saved" : ex.outcome === "recurring" ? "Declined" : "Asked again"}</span>
            <span className="text-[15px] leading-snug">
              {ok
                ? `The date library reads the model's phrase in the user's timezone: ${ex.date}. Stored in UTC.`
                : ex.outcome === "recurring"
                  ? "The model flagged it as repeating. Nothing is saved, and the bot says why."
                  : "No date came out, so nothing is saved. The bot asks instead of guessing."}
            </span>
          </div>
          <p className="label soft">Example clock: {NOW}.</p>
        </div>
      </div>
      <p className="label soft mt-3">Fixed examples, not a live model. The bot&apos;s replies are paraphrased.</p>
    </div>
  );
}
