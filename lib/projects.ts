/**
 * The project boxes, in the order they appear. First one top-left.
 */
export interface Project {
  slug: string;
  title: string;
  /** One or two sentences: what it is and why it exists. */
  description: string;
  link: string;
  year: string;
  /** Stack, three words at most each. */
  tags: readonly string[];
  status?: "new" | "upcoming";
  /** Whose work it was; drawn as the coloured tag in the box's corner. */
  kind: "personal" | "client" | "uni" | "tfg";
}

export const projects: readonly Project[] = [
  {
    slug: "tariff-to-erp",
    kind: "client",
    title: "Tariff to ERP",
    description:
      "Suppliers send price lists in every format. An AI agent writes a reader for each new one, then plain code matches 15,000 lines by exact rules and updates the ERP. No price ever comes from the model.",
    link: "https://github.com/frankllonch/tables-parser-app-frontend",
    year: "2025",
    tags: ["Python", "Odoo", "Claude"],
    status: "new",
  },
  {
    slug: "tariff-generator",
    kind: "client",
    title: "Tariff Generator",
    description:
      "A lighting brand kept its prices in six spreadsheets. Now one Excel and one page make all five price lists, in two languages, with photos.",
    link: "/projects/tariff-generator",
    year: "2026",
    tags: ["Excel", "JavaScript", "Python"],
    status: "new",
  },
  {
    slug: "claudia-valsells",
    kind: "client",
    title: "Claudia Valsells",
    description:
      "Web-portfolio for renowned artist Claudia Valsells from Barcelona, over 25 years of creative content organized in one place, my best work so far! Hope you like it (partner in crime: Laia Puig)",
    link: "https://www.claudiavalsells.com",
    year: "2026",
    tags: ["TypeScript", "WordPress", "No framework"],
    status: "new",
  },
  {
    slug: "whalfred",
    kind: "personal",
    title: "Whalfred",
    description:
      "A reminders assistant that lived in WhatsApp. Text it like a friend, \"call the dentist tomorrow at 9\", and it texted you back on time. Closed for now.",
    link: "/projects/whalfred",
    year: "2024 — 2025",
    tags: ["Django", "WhatsApp", "OpenAI"],
  },
  {
    slug: "personal-page",
    kind: "personal",
    title: "This Page",
    description:
      "This very page, steal my code if you want.",
    link: "https://github.com/frankllonch/personal_page",
    year: "2025",
    tags: ["Next.js", "Tailwind", "GSAP"],
    status: "new",
  },
  {
    slug: "drawings",
    kind: "personal",
    title: "Personal Gallery",
    description:
      "A personal project to create a new way to display my art and innovate in the art of portfolio making.",
    link: "https://onlyfranks.space",
    year: "Ongoing",
    tags: ["Painting", "Animation"],
  },
  {
    slug: "ocean-ecostructures-tfg",
    kind: "tfg",
    title: "Biodiversity to Balance Sheet",
    description:
      "A model that turns reef biodiversity data into euros, five ways, for ports and marinas. Degree thesis with Ocean Ecostructures.",
    link: "https://oceanecostructures.com/",
    year: "2025 — 2026",
    tags: ["Python", "Modelling", "Ecology"],
  },
  {
    slug: "ticketator",
    kind: "personal",
    title: "Ticketator",
    description:
      "Photograph a receipt, forget about it. n8n reads it, Firestore keeps it, Drive files it. Expense tracking for people who hate expense tracking.",
    link: "https://github.com/frankllonch/ticketator",
    year: "2025",
    tags: ["n8n", "Firestore", "Automation"],
  },
  {
    slug: "testifier-ai",
    kind: "personal",
    title: "Testifier AI",
    description:
      "Built to survive exam season: generates, grades and explains questions on AI and tech. A study partner that never gets tired of you.",
    link: "https://testifier-ai.vercel.app/",
    year: "2024",
    tags: ["Next.js", "LLM", "Education"],
  },
  {
    slug: "ww2-rag",
    kind: "uni",
    title: "WW2 RAG Chat",
    description:
      "A retrieval-augmented chatbot about the Second World War. Over-engineered for a history question, which was the point.",
    link: "https://github.com/frankllonch/ww2_RAG",
    year: "2024",
    tags: ["Python", "RAG", "LLM"],
  },
  {
    slug: "melanomapp",
    kind: "uni",
    title: "MelanomApp",
    description:
      "A classifier for skin lesions wrapped in a Streamlit app. Useful, a little frightening, more accurate than it has any right to be.",
    link: "https://github.com/frankllonch/melanomator",
    year: "2024",
    tags: ["Deep learning", "Streamlit", "Health"],
  },
  {
    slug: "dumbnetflix",
    kind: "uni",
    title: "DumbNetflix",
    description:
      "Netflix with the cleverness removed: the same films, no autoplay, no ads, nobody asking whether you are still watching.",
    link: "https://github.com/frankllonch/netflixpocho",
    year: "2023",
    tags: ["Web", "Streaming"],
  },
];
