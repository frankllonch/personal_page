"use client";

import { useEffect, useRef, useState } from "react";

type Message = { from: "you" | "bot"; text: string; buttons?: readonly string[] };
type Line = { step: string; detail: string };
type Phase = "pick" | "created" | "due" | "reschedule" | "end";

/** Made-up messages; each one takes a path the real bot takes. */
const EXAMPLES = [
  { text: "check in London flight @ next Friday", what: "check in London flight", human: "next friday 9am", when: "Friday at 09:00", day: "Friday", at: true },
  { text: "buy ingredients for dinner wednesday at 6", what: "buy ingredients for dinner", human: "wednesday 6pm", when: "Wednesday at 18:00", day: "Wednesday", at: false },
  { text: "change the smoke alarm batteries every 6 months", fail: "recurring" },
  { text: "call Alice the day after blablabla", fail: "date" },
] as const;

type Example = (typeof EXAMPLES)[number];

const IN: Line = { step: "Webhook", detail: "Meta posts the message to /webhook. It is stored, raw, as a RawMessage." };
const out = (template: string): Line => ({ step: "Graph API", detail: `Sends the ${template} template back to the chat.` });

function aiLine(json: Record<string, unknown>): Line {
  return { step: "OpenAI", detail: `gpt-3.5-turbo, temperature 0, JSON mode:\n${JSON.stringify(json, null, 2)}` };
}

/**
 * Whalfred only: a chat with the bot beside what the backend did for each
 * message. Scripted, nothing is sent anywhere; the steps and template names
 * are the real ones.
 */
export default function WhalfredTalk() {
  const [example, setExample] = useState<Example | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [lines, setLines] = useState<Line[]>([]);
  const [phase, setPhase] = useState<Phase>("pick");
  const chat = useRef<HTMLOListElement>(null);

  useEffect(() => {
    chat.current?.scrollTo({ top: chat.current.scrollHeight });
  }, [messages]);

  const say = (next: Message[], trace: Line[], to: Phase) => {
    setMessages((m) => [...m, ...next]);
    setLines(trace);
    setPhase(to);
  };

  function send(ex: Example) {
    setExample(ex);
    setMessages([]);
    const you: Message = { from: "you", text: ex.text };
    if ("fail" in ex && ex.fail === "recurring") {
      say(
        [you, { from: "bot", text: "Recurring reminders are not supported yet. Please create a single reminder for now." }],
        [
          IN,
          aiLine({ reminder_text: "change the smoke alarm batteries", reminder_due_time_human: null, due_time_is_parsable: false, is_using_at_sign_format: false, is_recurring_reminder: true }),
          { step: "Decide", detail: "Recurring, so nothing is saved." },
          out("CREATE_REMINDER_RECURRING_REMINDERS_NOT_IMPLEMENTED"),
        ],
        "end",
      );
      return;
    }
    if ("fail" in ex) {
      say(
        [you, { from: "bot", text: "I couldn't understand when you want to be reminded. Please try again with a clearer time or date." }],
        [
          IN,
          aiLine({ reminder_text: "call Alice", reminder_due_time_human: null, due_time_is_parsable: false, is_using_at_sign_format: false, is_recurring_reminder: false }),
          { step: "Decide", detail: "No time it can trust, so it asks again instead of guessing." },
          out("CREATE_REMINDER_UNPARSABLE_REMINDER_DATE"),
        ],
        "end",
      );
      return;
    }
    say(
      [you, { from: "bot", text: `OK, I'll remind you ${ex.when}.` }],
      [
        IN,
        { step: "Gate", detail: "Known number, under the free plan's limit, under 1,024 characters." },
        aiLine({ reminder_text: ex.what, reminder_due_time_human: ex.human, due_time_is_parsable: true, is_using_at_sign_format: ex.at, is_recurring_reminder: false }),
        { step: "parsedatetime", detail: `"${ex.human}" becomes an exact time in your timezone, then UTC.` },
        { step: "Postgres", detail: "A Reminder row, pending, with five send attempts." },
        out("CONFIRM_REMINDER_CREATION"),
      ],
      "created",
    );
  }

  function due() {
    if (!example || !("what" in example)) return;
    say(
      [{ from: "bot", text: `Reminder: ${example.what}`, buttons: ["Done", "Reschedule", "Delete"] }],
      [
        { step: "Sender", detail: "A worker asks Postgres every half second for reminders whose time has come." },
        { step: "Found", detail: `remind_at <= now: "${example.what}".` },
        out("REMINDER_DUE, with three buttons,"),
        { step: "If it fails", detail: "One attempt is spent. After five, the admins get a WhatsApp." },
      ],
      "due",
    );
  }

  function button(label: string) {
    const you: Message = { from: "you", text: label };
    const tap: Line = { step: "Webhook", detail: `A button reply, "${label}", linked to its reminder.` };
    if (label === "Done") say([you, { from: "bot", text: "Done!" }], [tap, { step: "Postgres", detail: "is_done = true." }, out("REMINDER_DONE")], "end");
    if (label === "Delete") say([you, { from: "bot", text: "Deleted!" }], [tap, { step: "Postgres", detail: "is_deleted = true." }, out("REMINDER_DELETED")], "end");
    if (label === "Reschedule")
      say(
        [you, { from: "bot", text: "When would you like to be reminded?", buttons: ["Tomorrow", "Next Monday"] }],
        [
          tap,
          { step: "Wait", detail: "A UserInputExpectation: the next message you send is read as a date, by OpenAI and parsedatetime." },
          out("RESCHEDULE_REMINDER_OPTIONS"),
        ],
        "reschedule",
      );
    if (label === "Tomorrow" || label === "Next Monday")
      say(
        [you, { from: "bot", text: `Cool! You will be reminded ${label.toLowerCase()} at 09:00.` }],
        [tap, { step: "Postgres", detail: `remind_at moves to ${label.toLowerCase()}, 09:00, and the reminder is pending again.` }, out("CONFIRM_RESCHEDULE_BY_BUTTON")],
        "end",
      );
  }

  function again() {
    setExample(null);
    setMessages([]);
    setLines([]);
    setPhase("pick");
  }

  const last = messages[messages.length - 1];

  return (
    <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] border border-line">
      <div className="flex flex-col min-h-[30rem]">
        <div className="flex items-baseline justify-between p-4 border-b border-line label soft">
          <span>WhatsApp</span>
          <span>Whalfred</span>
        </div>
        <ol ref={chat} className="flex-1 max-h-[24rem] overflow-y-auto p-4 flex flex-col gap-3" aria-live="polite">
          {messages.length === 0 && <li className="soft text-[15px]">Pick a message to send.</li>}
          {messages.map((m, k) => (
            <li
              key={k}
              className={`max-w-[85%] border px-3 py-2 text-[15px] leading-snug ${
                m.from === "you" ? "self-end border-(--accent)" : "self-start border-line"
              }`}
            >
              {m.text}
              {m.buttons && (
                <span className="mt-2 flex flex-wrap gap-x-4 gap-y-1 label text-(--accent)">
                  {m.buttons.map((b) => (
                    <span key={b}>{b}</span>
                  ))}
                </span>
              )}
            </li>
          ))}
        </ol>
        <div className="p-4 border-t border-line flex flex-wrap gap-3">
          {phase === "pick" &&
            EXAMPLES.map((ex) => (
              <button key={ex.text} type="button" className="demo-btn text-left" onClick={() => send(ex)}>
                {ex.text}
              </button>
            ))}
          {phase === "created" && example && "day" in example && (
            <button type="button" className="demo-btn" onClick={due}>
              Skip to {example.day}
            </button>
          )}
          {(phase === "due" || phase === "reschedule") &&
            last?.buttons?.map((b) => (
              <button key={b} type="button" className="demo-btn" onClick={() => button(b)}>
                {b}
              </button>
            ))}
          {phase === "end" && (
            <button type="button" className="demo-btn" onClick={again}>
              Again
            </button>
          )}
        </div>
      </div>
      <div className="border-t md:border-t-0 md:border-l border-line">
        <div className="p-4 border-b border-line label soft">Behind it</div>
        {lines.length === 0 ? (
          <p className="p-4 soft text-[15px]">Each step the backend takes shows up here.</p>
        ) : (
          <ol>
            {lines.map((l) => (
              <li key={l.step + l.detail} className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-3 p-4 border-b border-line last:border-b-0">
                <span className="label text-(--accent)">{l.step}</span>
                <span className="text-[14px] leading-snug whitespace-pre-wrap break-words">{l.detail}</span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}
