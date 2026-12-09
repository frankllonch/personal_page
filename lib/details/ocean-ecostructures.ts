import type { ProjectDetail } from "./types";

/**
 * Degree thesis with Ocean Ecostructures: "From biodiversity to the balance
 * sheet". The sites stay anonymous (Port, Marina 1, Marina 2) as in the thesis,
 * and every euro figure is modelled potential, not a market value.
 */
export const oceanEcostructures: ProjectDetail = {
  slug: "ocean-ecostructures-tfg",
  title: "Biodiversity to Balance Sheet",
  accent: "#2EB8FF",
  kicker: "Degree thesis  ·  2025 — 2026  ·  Ocean Ecostructures",
  pitch:
    "Artificial reefs bring life back to ports. This model says what that life is worth: it turns field biodiversity data into euros through five economic levers, and finds that the value follows the size of the host, not the health of the reef.",
  facts: [
    { label: "For", value: "Ocean Ecostructures, as a Mathematical Engineering thesis" },
    { label: "Built with", value: "Python, Streamlit, Plotly" },
    { label: "Role", value: "Model, data pipeline and dashboard" },
    { label: "Grade", value: "9 out of 10" },
  ],
  blocks: [
    {
      type: "stats",
      stats: [
        { value: "94", label: "Reef units analysed, across one port and two marinas" },
        { value: "5", label: "Economic levers, each with its own formula" },
        { value: "€1.6M", label: "Modelled potential per year for the port, central scenario" },
        { value: "10×", label: "Gap in value per unit between sites with the same ecology" },
        { value: "<1%", label: "Of the value comes from nature credits" },
      ],
    },
    {
      type: "pipeline",
      title: "From seabed to euros",
      note: "A simulated run. Tap a stage to see what it does.",
      inputs: ["Dives", "Plates", "Water"],
      output: "€ / year",
      total: 600,
      unit: "field samples",
      stages: [
        {
          label: "Sample",
          line: "Field campaigns",
          points: [
            "Biomass, species richness, cover and water quality, per reef unit and date.",
            "Units no longer active leave here.",
          ],
          exits: [{ label: "Inactive unit", share: 0.08 }],
        },
        {
          label: "Score",
          line: "Seven indicators",
          points: [
            "Four for the seabed habitat, three for the water column, each on a fixed scale.",
            "Missing cover or biomass is filled from a curve fitted against the unit's age, and flagged.",
          ],
          pause: { share: 0.25, ms: 1800 },
        },
        {
          label: "Condition",
          line: "0 to 5 per unit",
          points: [
            "The indicators combine into one condition per unit, discounted by the pressure on its site.",
            "It grows along a saturating curve, C(t) = a(1 − e^−bt), and never reaches 5.",
          ],
        },
        {
          label: "Credits",
          line: "Quality hectares",
          points: [
            "Condition becomes quality hectares, with 200 units counting as one.",
            "A working convention, not a certified credit.",
          ],
        },
        {
          label: "Levers",
          line: "Five ways to value",
          points: [
            "ESG reporting, green procurement, sustainable finance, reputation and nature credits.",
            "Each has its own economic variable and formula, backed by EU regulation and the literature.",
          ],
        },
        {
          label: "Scenarios",
          line: "Three, never one",
          points: [
            "Conservative, central and optimistic. Every result is a range.",
            "The uncertainty is always on the page, never hidden in a single number.",
          ],
        },
        {
          label: "Index",
          line: "Rank the sites",
          points: [
            "The total per site, divided by the largest: a relative index from 0 to 1.",
            "It ranks sites inside a sample. It is not a market price.",
          ],
        },
      ],
    },
    {
      type: "custom",
      component: "lever-explorer",
      title: "Try the model",
      note: "The thesis numbers. Modelled potential, not market value.",
    },
    {
      type: "custom",
      component: "reef-gap",
      title: "Same reef, ten times the value",
      note: "Central scenario.",
    },
    {
      type: "mindmap",
      title: "The five levers",
      center: "Reef value",
      branches: [
        { label: "ESG reporting", leaves: ["Cheaper verification", "Ready made indicators", "CSRD and TNFD"] },
        { label: "Green procurement", leaves: ["Award criteria", "Higher win rate", "Public tenders"] },
        { label: "Sustainable finance", leaves: ["Lower cost of capital", "Linked loans", "Blue bonds"] },
        { label: "Reputation", leaves: ["Social licence", "Fewer conflicts", "Scales with revenue"] },
        { label: "Nature credits", leaves: ["Quality hectares", "Verra Nature Framework", "A market still forming"] },
      ],
    },
  ],
  ask: "A project that joined two of my passions, data and the ocean. If you have a problem like that, write to me.",
};
