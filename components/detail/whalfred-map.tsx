"use client";

import { useEffect, useRef, useState } from "react";

const W = 160;
const H = 60;

/** The parts, placed on a 920 × 510 board. */
const NODES = {
  you: { x: 20, y: 200, name: "You", line: "in WhatsApp" },
  meta: { x: 230, y: 200, name: "WhatsApp API", line: "Meta's cloud" },
  api: { x: 470, y: 200, name: "Django API", line: "webhooks + REST" },
  db: { x: 740, y: 200, name: "Postgres", line: "reminders, messages" },
  web: { x: 230, y: 30, name: "Website", line: "Nuxt 3" },
  stripe: { x: 740, y: 30, name: "Stripe", line: "premium plan" },
  ai: { x: 470, y: 400, name: "OpenAI", line: "sentence to JSON" },
  sender: { x: 740, y: 400, name: "Sender loop", line: "every 0.5 s" },
} as const;

type NodeId = keyof typeof NODES;

/** The wires between them. `d` is drawn so the dashes run in the direction of `from → to`. */
const EDGES = {
  "you-meta": "M180,230 H230",
  "meta-api": "M390,230 H470",
  "api-db": "M630,230 H740",
  "api-ai": "M550,260 V400",
  "db-sender": "M820,400 V260",
  "sender-meta": "M820,460 V490 H310 V260",
  "you-web": "M100,200 V60 H230",
  "web-api": "M390,75 L500,200",
  "web-stripe": "M390,45 H740",
  "stripe-api": "M740,75 L600,200",
} as const;

type EdgeId = keyof typeof EDGES;

const FLOWS: readonly { label: string; line: string; nodes: readonly NodeId[]; edges: readonly EdgeId[]; steps: readonly string[] }[] = [
  {
    label: "Set",
    line: "Text a reminder",
    nodes: ["you", "meta", "api", "ai", "db"],
    edges: ["you-meta", "meta-api", "api-ai", "api-db"],
    steps: [
      "You text Whalfred. Meta calls the API's webhook with your message.",
      "The API stores the raw message, checks your account and plan, and asks the model to split the sentence into what and when.",
      "Code turns the \"when\" into a real date in your timezone and saves the reminder.",
      "The reply goes back the way it came: \"OK, I'll remind you at…\" with the exact day and time.",
    ],
  },
  {
    label: "Ring",
    line: "The reminder is due",
    nodes: ["db", "sender", "meta", "you"],
    edges: ["db-sender", "sender-meta", "you-meta"],
    steps: [
      "A small loop asks the database twice a second: what is due, pending and not deleted?",
      "Each one is sent through WhatsApp with three buttons: done, delete, reschedule.",
      "A failed send costs one attempt. After five, the team gets a message about it.",
      "No queue, no Redis, no scheduler service. A loop over one table is enough at this size.",
    ],
  },
  {
    label: "Snooze",
    line: "Reschedule it",
    nodes: ["you", "meta", "api", "ai", "db"],
    edges: ["you-meta", "meta-api", "api-ai", "api-db"],
    steps: [
      "You tap Reschedule. The bot offers quick buttons, like tomorrow or next Monday.",
      "It also remembers, for a while, that your next message is the answer to that question.",
      "Type \"in two weeks\" instead and the same model and date library read it.",
      "The reminder moves, and the bot confirms the new time.",
    ],
  },
  {
    label: "Sign in",
    line: "A PIN over WhatsApp",
    nodes: ["you", "web", "api", "db", "meta"],
    edges: ["you-web", "web-api", "api-db", "meta-api", "you-meta"],
    steps: [
      "On the website you type your phone number. That is the whole form.",
      "The API makes a six digit PIN and sends it to you over WhatsApp. No password, no email.",
      "Type the PIN and the site gets a token. From there it can list, create and edit your reminders.",
      "Links the bot sends in the chat carry a single use token, so one tap signs you in.",
    ],
  },
  {
    label: "Pay",
    line: "Free to premium",
    nodes: ["you", "web", "stripe", "api", "db"],
    edges: ["you-web", "web-stripe", "stripe-api", "api-db"],
    steps: [
      "The free plan caps how many open reminders you can have. Past the cap the bot says so.",
      "The upgrade page shows Stripe's pricing table. Card details never touch Whalfred.",
      "Stripe calls a signed webhook when a subscription starts, changes or ends.",
      "The API maps the Stripe price to a plan on your user. The bot reads the plan on your next message.",
    ],
  },
];

/**
 * Whalfred only: the system as one board. Eight parts and the wires between
 * them; picking a journey lights the parts it touches and runs dashes along
 * its wires. Plays through the journeys by itself until someone picks one.
 */
export default function WhalfredMap() {
  const root = useRef<HTMLDivElement>(null);
  const [flow, setFlow] = useState(0);
  const [auto, setAuto] = useState(true);

  useEffect(() => {
    const el = root.current;
    if (!el || !auto) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer = 0;
    const io = new IntersectionObserver(([e]) => {
      window.clearInterval(timer);
      if (e.isIntersecting) timer = window.setInterval(() => setFlow((f) => (f + 1) % FLOWS.length), 4200);
    });
    io.observe(el);
    return () => {
      window.clearInterval(timer);
      io.disconnect();
    };
  }, [auto]);

  const pick = (i: number) => {
    setAuto(false);
    setFlow(i);
  };
  const current = FLOWS[flow];

  return (
    <div ref={root} className="wf">
      <div className="wf-board">
        <svg viewBox="0 0 920 510" role="img" aria-label={`Architecture diagram. Journey shown: ${current.line}.`}>
          {(Object.keys(EDGES) as EdgeId[]).map((id) => (
            <path key={id} d={EDGES[id]} className="wf-edge" data-lit={current.edges.includes(id) || undefined} />
          ))}
          {(Object.keys(NODES) as NodeId[]).map((id) => {
            const n = NODES[id];
            return (
              <g key={id} className="wf-node" data-lit={current.nodes.includes(id) || undefined}>
                <rect x={n.x} y={n.y} width={W} height={H} />
                <text x={n.x + 12} y={n.y + 26} className="wf-name">
                  {n.name}
                </text>
                <text x={n.x + 12} y={n.y + 45} className="wf-line">
                  {n.line}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="wf-flows" role="tablist" aria-label="Journeys">
        {FLOWS.map((f, i) => (
          <button key={f.label} type="button" role="tab" aria-selected={i === flow} className="tflow-step" data-active={i === flow || undefined} onClick={() => pick(i)}>
            <span className="label soft">{String(i + 1).padStart(2, "0")}</span>
            <span className="tflow-step-label">{f.label}</span>
            <span className="label soft">{f.line}</span>
          </button>
        ))}
      </div>
      <ol className="wf-steps" role="tabpanel">
        {current.steps.map((s, i) => (
          <li key={s}>
            <span className="wf-num">{i + 1}</span>
            <span className="text-[15px] leading-snug">{s}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
