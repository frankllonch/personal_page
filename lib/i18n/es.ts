import type { Translation } from "./content";

/** Español. */
export const es: Translation = {
  ui: {
    nav: { projects: "Proyectos", experience: "Experiencia", education: "Formación", useless: "Cosas inútiles", contact: "Contacto" },
    // Escrito así a propósito, como el original.
    sections: { projects: "Proyectos", experience: "Experiencia", education: "Formación", useless: "cosas inutiles q no sabias q necesitabas" },
    skills: "Habilidades",
    languages: "Idiomas",
    contact: "Contacto",
    elsewhere: "En la red",
    source: "Código",
    after: "Inspirado en gabrielferrate.com",
    status: { new: "Nuevo", upcoming: "Próximamente" },
    kind: { personal: "Personal", client: "Cliente", uni: "Trabajo uni", tfg: "TFG" },
    useless: {
      radar: {
        title: "Radar de vuelos",
        line: "Qué aviones tienes encima ahora mismo, de dónde vienen y adónde van. Te pide la ubicación.",
      },
      shader: {
        title: "Shader de olas",
        line: "Una superficie de olas para doblar, tocar y recolorear. Arrastra para girar, haz scroll para hacer zoom, haz clic para crear ondas.",
      },
      start: "Empezar",
      clickToPlay: "Haz clic para jugar",
      expand: "Ampliar sobre la página",
      shrink: "Volver a la página",
      close: "Cerrar",
    },
    language: "Idioma",
  },
  statement:
    "¡Hola, gracias por venir! Déjame presentarme: soy Frank, graduado en matemáticas y afincado en Barcelona. Me especializo en crear herramientas de IA fiables, útiles y hechas a medida para pequeñas y medianas empresas, que convierten meses de trabajo repetitivo en solo unos clics. También me estoy adentrando en el mundo de los portfolios para artistas y creativos, como una forma de explorar mi lado creativo a través de mis conocimientos técnicos. ¡Echa un vistazo a mis proyectos y no dudes en contactarme si crees que mi trabajo te puede interesar!",
  facts: [
    { label: "Vivo en", value: "Barcelona" },
    { label: "Estudios", value: "Grado en Ingeniería Matemática, UAX" },
    { label: "Ahora", value: "Consultoría de IA para pymes y diseño web para creativos y artistas" },
    { label: "Abierto a", value: "Proyectos freelance de consultoría de IA y diseño web" },
  ],
  skills: {
    "AI & data": {
      label: "IA y datos",
      items: ["Python", "Aprendizaje automático", "Aprendizaje profundo", "LLMs y RAG", "Series temporales", "pandas", "Pipelines de datos", "Estadística", "Optimización"],
    },
    Web: { label: "Web" },
    Automation: {
      label: "Automatización",
      items: ["n8n", "Firebase", "Lectura de Excel y PDF", "Integraciones con Odoo", "Analítica en la nube"],
    },
    "Design & art": {
      label: "Diseño y arte",
      items: ["Diseño web", "Diseño de interfaces", "Animación", "Motion design", "Ilustración", "Pintura", "Programación creativa"],
    },
  },
  languages: ["Catalán", "Español", "Inglés", "Portugués"],
  links: { Email: "Correo" },
  entries: {
    "Grupo Sirt": {
      role: "Ingeniero de datos, en prácticas",
      note: "Pipelines e informes para un grupo industrial: llevar los números de donde estaban a donde la gente los necesitaba.",
    },
    "Dive Inn Menorca": {
      role: "Instructor de buceo",
      note: "Veranos dando cursos de aguas abiertas. La mejor lección para aprender a explicar cosas complicadas con calma.",
    },
    DeNexus: {
      role: "Analista de datos cripto",
      note: "Datos on-chain y de mercado para modelos de riesgo cibernético: scraping, limpieza, y aprender lo que cuesta un buen dataset.",
    },
    "Universidade Federal da Bahia": {
      role: "Estudiante de intercambio",
      note: "Un semestre de matemáticas en portugués, y de Salvador.",
    },
    "Ocean Ecostructures": {
      role: "Trabajo de fin de grado",
      note: "Analítica en la nube e IA para la biodiversidad marina: convertir los datos de seguimiento de arrecifes artificiales en algo con lo que un biólogo pueda actuar.",
    },
    "Universidad Alfonso X el Sabio": {
      role: "Grado en Ingeniería Matemática",
      note: "Estadística, optimización, aprendizaje automático, y la programación justa para poner en marcha lo que dicen las matemáticas.",
    },
  },
  projects: {
    "tariff-to-erp": {
      description:
        "Los proveedores envían tarifas en todos los formatos. Esto las lee, cruza 15.000 líneas con reglas exactas y actualiza el ERP con un botón para deshacer.",
    },
    "tariff-generator": {
      description:
        "Una marca de iluminación tenía sus precios en seis hojas de cálculo. Ahora un Excel y una página generan las cinco tarifas, en dos idiomas y con fotos.",
    },
    "claudia-valsells": {
      description:
        "La web de una pintora donde 273 obras se juntan en una sola pila y se reparten en una cuadrícula al hacer scroll. Sin framework, y ella sigue publicando desde WordPress.",
    },
    "personal-page": {
      title: "Esta página",
      description: "La web que estás leyendo. Una página, Inter, cuatro líneas y un efecto de texto que se niega a irse.",
    },
    "ocean-ecostructures-tfg": {
      title: "De la biodiversidad al balance",
      description:
        "Un modelo que convierte los datos de biodiversidad de los arrecifes en euros, de cinco maneras, para puertos y marinas. TFG con Ocean Ecostructures.",
    },
    ticketator: {
      description:
        "Hazle una foto al ticket y olvídate. n8n lo lee, Firestore lo guarda y Drive lo archiva. Control de gastos para quien odia controlar gastos.",
    },
    "testifier-ai": {
      description:
        "Hecho para sobrevivir a la época de exámenes: genera, corrige y explica preguntas sobre IA y tecnología. Un compañero de estudio que nunca se cansa de ti.",
    },
    "ww2-rag": {
      description:
        "Un chatbot con generación aumentada por recuperación (RAG) sobre la Segunda Guerra Mundial. Sobredimensionado para una pregunta de historia, que era justo la gracia.",
    },
    melanomapp: {
      description:
        "Un clasificador de lesiones de piel dentro de una app de Streamlit. Útil, un poco inquietante y más preciso de lo que tendría derecho a ser.",
    },
    dumbnetflix: {
      description:
        "Netflix sin la astucia: las mismas películas, sin reproducción automática, sin anuncios, sin nadie preguntando si sigues ahí.",
    },
    drawings: {
      title: "Galería personal",
      year: "En curso",
      description: "Un proyecto personal para crear una nueva forma de mostrar mi arte e innovar en el arte de hacer portfolios.",
    },
  },
  tags: {
    "No framework": "Sin framework",
    Modelling: "Modelización",
    Ecology: "Ecología",
    Automation: "Automatización",
    Education: "Educación",
    Health: "Salud",
    Painting: "Pintura",
    Animation: "Animación",
  },
};
