/**
 * Everything written on the page that is not a project. Plain text, edited
 * here and nowhere else.
 */

export const site = {
  name: "Frank Llonch",
  signature: "frank",
  /** The big statement at the top: who, where, what — in three sentences. */
  statement:
    "Hi, thank you for visiting! Let me introduce myself: I am Frank, a maths graduate based in Barcelona. I specialize in making AI tools that are reliable, useful and tailored to small and medium businesses, turning repetitive, months-long work into just a few clicks. I am also entering the world of portfolio making for artists and creatives, as a way to explore my creative side through my technical know-how. Take a look at my projects, and please contact me if you feel my work could interest you!",
  /** Short facts under the statement. */
  facts: [
    { label: "Based", value: "Barcelona" },
    { label: "Studied", value: "BSc Mathematical Engineering, UAX" },
    { label: "Now", value: "AI consulting for SMEs (PYMEs) and web design for creatives and artists" },
    { label: "Open to", value: "Freelance AI consulting and web design projects" },
  ],
  /** Under the facts: what I can do, grouped, and the languages I speak. */
  skills: [
    {
      label: "AI & data",
      items: ["Python", "Machine learning", "Deep learning", "LLMs & RAG", "Time series", "pandas", "Data pipelines", "Statistics", "Optimisation"],
    },
    {
      label: "Web",
      items: ["TypeScript", "React", "Next.js", "Tailwind", "GSAP", "Framer Motion", "WebGL shaders", "WordPress", "Django", "Streamlit"],
    },
    {
      label: "Automation",
      items: ["n8n", "Firebase", "Excel & PDF parsing", "Odoo integrations", "Cloud analytics"],
    },
    {
      label: "Design & art",
      items: ["Web design", "UI design", "Animation", "Motion design", "Illustration", "Painting", "Creative coding"],
    },
  ],
  languages: ["Catalan", "Spanish", "English", "Portuguese"],
  email: "llonchfrank@gmail.com",
  links: [
    { label: "GitHub", href: "https://github.com/frankllonch" },
    { label: "LinkedIn", href: "https://linkedin.com/in/frankllonch" },
    { label: "Instagram", href: "https://www.instagram.com/notonlyfranks/" },
    { label: "Email", href: "mailto:llonchfrank@gmail.com" },
    { label: "CV", href: "/cv.pdf" },
  ],
} as const;

export interface Entry {
  /** Where. */
  name: string;
  /** What: the role or the degree. */
  role: string;
  place: string;
  /** "2023" or "2025 —" for something still running. */
  period: string;
  /** One line on what actually happened there. */
  note: string;
  href: string;
  image: string;
  /** White logo on transparent: flip it to black when the box turns white on hover. */
  invertOnHover?: boolean;
}

export const works: readonly Entry[] = [
  {
    name: "Grupo Sirt",
    role: "Data engineer, intern",
    place: "Barcelona",
    period: "2025",
    note: "Pipelines and reporting for an industrial group: getting the numbers from where they were to where people needed them.",
    href: "https://www.linkedin.com/company/sirt/?originalSubdomain=es",
    image: "/images/sirt.png",
  },
  {
    name: "Dive Inn Menorca",
    role: "Diving instructor",
    place: "Menorca",
    period: "2025",
    note: "Summers teaching open-water courses. The best lesson in explaining complicated things calmly.",
    href: "https://www.diveinnmenorca.com/",
    image: "/images/diveinn-mark.png",
  },
  {
    name: "DeNexus",
    role: "Crypto data analyst",
    place: "Madrid",
    period: "2023",
    note: "On-chain and market data for cyber-risk models: scraping, cleaning, and learning what a good dataset costs.",
    href: "https://www.denexus.io/",
    image: "/images/denexus-bright.png",
  },
];

export const education: readonly Entry[] = [
  {
    name: "Universidade Federal da Bahia",
    role: "Exchange student",
    place: "Salvador de Bahía",
    period: "2026",
    note: "A semester of mathematics in Portuguese, and of Salvador.",
    href: "https://www2.ubu.es/masted/es/universidade-federal-da-bahia",
    image: "/images/ufba.png",
  },
  {
    name: "Ocean Ecostructures",
    role: "Final degree project",
    place: "Barcelona",
    period: "2025 — 2026",
    note: "Cloud analytics and AI for marine biodiversity: turning monitoring data from artificial reefs into something a biologist can act on.",
    href: "https://oceanecostructures.com/",
    image: "/images/ocean-ecostructures.png",
  },
  {
    name: "Universidad Alfonso X el Sabio",
    role: "BSc Mathematical Engineering",
    place: "Madrid",
    period: "2022 — 2026",
    note: "Statistics, optimisation, machine learning, and enough programming to ship what the maths says.",
    href: "https://www.uax.com/",
    image: "/images/uax-logo-alpha.png",
    invertOnHover: true,
  },
];
