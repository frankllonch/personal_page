import type { ProjectDetail } from "./types";

/**
 * Whalfred, the reminders assistant that lived in WhatsApp (2024 to 2025, closed for now). A team project
 * (Jordi Llonch and Gabi Ferraté started it, Frank joined later; the repo is private and not Frank's), so the page describes how it works
 * and claims no numbers about users. The run in the pipeline is a simulation.
 */
export const whalfred: ProjectDetail = {
  slug: "whalfred",
  title: "Whalfred",
  accent: "#25D366",
  kicker: "Case study  ·  2024 — 2025  ·  Team project  ·  Closed for now",
  pitch:
    "A reminders assistant that lived in WhatsApp. You texted it the way you would text a friend, \"call the dentist tomorrow at 9\", and at that time it texted you back. No app to install, nothing new to learn. Jordi Llonch and Gabi Ferraté started it and I joined in later. We closed it in 2025; this is how it worked.",
  facts: [
    { label: "For", value: "Anyone who already lives in WhatsApp" },
    { label: "Speaks", value: "Plain language in, three buttons out" },
    { label: "Built with", value: "Django, Postgres, OpenAI, Nuxt" },
    { label: "Status", value: "Closed for now" },
    { label: "Started by", value: "Jordi Llonch", href: "https://github.com/jordillonx" },
    { label: "And", value: "Gabi Ferraté", href: "https://github.com/gferrate" },
  ],
  blocks: [
    {
      type: "stats",
      stats: [
        { value: "0", label: "Apps to install. It is a contact in your phone" },
        { value: "1", label: "Message to set a reminder" },
        { value: "3", label: "Buttons when it is due: done, delete, reschedule" },
        { value: "0.5 s", label: "How often it checks what is due" },
        { value: "5", label: "Tries to deliver before it tells the team" },
      ],
    },
    {
      type: "custom",
      component: "whalfred-map",
      title: "How it works",
      note: "Eight parts, five journeys. Pick a journey to light its path.",
    },
    {
      type: "custom",
      component: "whalfred-chat",
      title: "What the AI does, and what it does not",
      note: "Pick a message. The model only reads; plain code decides the date.",
    },
    {
      type: "pipeline",
      title: "One message, start to finish",
      note: "A simulated run. Tap a stage to see what it does.",
      inputs: ["Text", "Button", "Command"],
      output: "Reminder",
      total: 400,
      unit: "messages",
      stages: [
        {
          label: "Receive",
          line: "A webhook from Meta",
          points: [
            "WhatsApp calls the server for every message, button tap and delivery receipt.",
            "The raw message is stored first, in and out, so any conversation can be replayed.",
          ],
        },
        {
          label: "Route",
          line: "What kind is it",
          points: [
            "A command like /list, a button tap, an answer the bot was waiting for, or a new reminder.",
            "Commands and buttons never touch the AI. They are answered straight from the database.",
          ],
          exits: [{ label: "Command or button", share: 0.3 }],
        },
        {
          label: "Guard",
          line: "Three cheap checks",
          points: [
            "Unknown number: here is how to make an account. Free plan full: here is the upgrade.",
            "Longer than WhatsApp lets the bot answer: please shorten it. All of this before any AI cost.",
          ],
          exits: [{ label: "No account, plan full, too long", share: 0.1 }],
        },
        {
          label: "Read",
          line: "The model, on a leash",
          points: [
            "An OpenAI model at temperature zero splits the text into what and when, and answers in strict JSON.",
            "It also flags repeating reminders, which are not supported and are declined politely.",
          ],
          exits: [{ label: "Repeating, declined", share: 0.06, tone: "bad" }],
        },
        {
          label: "Date",
          line: "Code, not AI",
          points: [
            "A date library turns \"next Friday at 9\" into a real moment in the user's timezone, then into UTC.",
            "If no date comes out, the bot asks again instead of guessing.",
          ],
          exits: [{ label: "No date found", share: 0.08, tone: "bad" }],
        },
        {
          label: "Save",
          line: "One row, one reply",
          points: [
            "The reminder is saved and the bot confirms with the exact day and time it understood.",
            "The confirmation is linked to the reminder, so a reply to it lands on the right one.",
          ],
        },
        {
          label: "Ring",
          line: "When the time comes",
          points: [
            "A small loop asks the database twice a second for whatever is due and sends it with three buttons.",
            "A failed send is retried. After five, the team gets a WhatsApp about it.",
          ],
          pause: { share: 1, ms: 1800 },
        },
      ],
    },
    {
      type: "layers",
      title: "The stack",
      note: "Drag to turn it.",
      layers: [
        { label: "WhatsApp", note: "The whole interface. Meta's Cloud API in, templates and buttons out.", pattern: "dots" },
        { label: "Nuxt 3 site", note: "Vue 3, Pinia and Tailwind. Sign up, list, timezone, upgrade.", pattern: "grid" },
        { label: "Django API", note: "Python 3.11, Django REST Framework, gunicorn. Webhooks and REST.", pattern: "rows" },
        { label: "OpenAI + parsedatetime", note: "The model reads the sentence, the library works out the date.", pattern: "diag" },
        { label: "Sender loop", note: "The same code as the API, run as a worker. No queue, no Redis.", pattern: "cross" },
        { label: "Postgres", note: "Reminders, users, plans and every raw message.", pattern: "solid" },
      ],
    },
    {
      type: "mindmap",
      title: "The whole thing on one map",
      center: "Whalfred",
      branches: [
        { label: "Understands", leaves: ["Plain sentences", "The @ shortcut", "Quick buttons", "/help, /list, /set-timezone"] },
        { label: "Answers with", leaves: ["A confirmation", "The reminder", "Done, delete, reschedule", "A login PIN"] },
        { label: "Keeps", leaves: ["Reminders in UTC", "Your timezone", "Every raw message", "Delivery receipts"] },
        { label: "Refuses", leaves: ["Repeating reminders", "Dates it cannot read", "Messages too long", "Guessing"] },
        { label: "Charges with", leaves: ["A free plan with a cap", "Stripe subscription", "Customer portal", "Webhooks to the plan"] },
        { label: "Runs on", leaves: ["Docker", "Google Cloud Run", "Cloud SQL", "Sentry for errors"] },
      ],
    },
    {
      type: "custom",
      component: "whalfred-talk",
      title: "Try it yourself!",
      note: "Scripted. The steps under Behind it are what the real backend does.",
    },
  ],
  ask: "Have an idea that should live inside a chat instead of one more app? That is the kind of problem I like.",
};
