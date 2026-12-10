import type { Translation } from "./content";

/** Català. */
export const ca: Translation = {
  ui: {
    nav: { projects: "Projectes", experience: "Experiència", education: "Formació", useless: "Coses inútils", contact: "Contacte" },
    // Escrit així a propòsit, com l'original.
    sections: { projects: "Projectes", experience: "Experiència", education: "Formació", useless: "coses inutils q no sabies q necessitaves" },
    skills: "Habilitats",
    languages: "Idiomes",
    contact: "Contacte",
    elsewhere: "A la xarxa",
    source: "Codi",
    after: "Inspirat en gabrielferrate.com",
    status: { new: "Nou", upcoming: "Aviat" },
    kind: { personal: "Personal", client: "Client", uni: "Treball uni", tfg: "TFG" },
    useless: {
      radar: {
        title: "Radar de vols",
        line: "Quins avions tens a sobre ara mateix, d'on venen i on van. Et demana la ubicació.",
      },
      shader: {
        title: "Shader d'ones",
        line: "Una superfície d'ones per doblegar, tocar i tornar a pintar. Arrossega per girar, fes scroll per fer zoom, clica per fer ones.",
      },
      start: "Comença",
      clickToPlay: "Clica per jugar",
      expand: "Amplia sobre la pàgina",
      shrink: "Torna a la pàgina",
      close: "Tanca",
    },
    language: "Idioma",
  },
  statement:
    "Hola, gràcies per venir! Deixa'm presentar-me: soc en Frank, graduat en matemàtiques i establert a Barcelona. M'especialitzo a crear eines d'IA fiables, útils i fetes a mida per a petites i mitjanes empreses, que converteixen feina repetitiva de mesos en només uns quants clics. També m'estic endinsant en el món dels portfolios per a artistes i creatius, com una manera d'explorar el meu costat creatiu a través dels meus coneixements tècnics. Fes un cop d'ull als meus projectes i no dubtis a contactar-me si creus que la meva feina et pot interessar!",
  facts: [
    { label: "Viu a", value: "Barcelona" },
    { label: "Estudis", value: "Grau en Enginyeria Matemàtica, UAX" },
    { label: "Ara", value: "Consultoria d'IA per a pimes i disseny web per a creatius i artistes" },
    { label: "Obert a", value: "Projectes freelance de consultoria d'IA i disseny web" },
  ],
  skills: {
    "AI & data": {
      label: "IA i dades",
      items: ["Python", "Aprenentatge automàtic", "Aprenentatge profund", "LLMs i RAG", "Sèries temporals", "pandas", "Pipelines de dades", "Estadística", "Optimització"],
    },
    Web: { label: "Web" },
    Automation: {
      label: "Automatització",
      items: ["n8n", "Firebase", "Lectura d'Excel i PDF", "Integracions amb Odoo", "Analítica al núvol"],
    },
    "Design & art": {
      label: "Disseny i art",
      items: ["Disseny web", "Disseny d'interfícies", "Animació", "Motion design", "Il·lustració", "Pintura", "Programació creativa"],
    },
  },
  languages: ["Català", "Castellà", "Anglès", "Portuguès"],
  links: { Email: "Correu" },
  entries: {
    "Grupo Sirt": {
      role: "Enginyer de dades, en pràctiques",
      note: "Pipelines i informes per a un grup industrial: portar les xifres d'on eren fins on la gent les necessitava.",
    },
    "Dive Inn Menorca": {
      role: "Instructor de busseig",
      note: "Estius fent cursos d'aigües obertes. La millor lliçó per aprendre a explicar coses complicades amb calma.",
    },
    DeNexus: {
      role: "Analista de dades cripto",
      note: "Dades on-chain i de mercat per a models de risc cibernètic: scraping, neteja, i aprendre quant costa un bon dataset.",
    },
    "Universidade Federal da Bahia": {
      role: "Estudiant d'intercanvi",
      place: "Salvador de Bahia",
      note: "Un semestre de matemàtiques en portuguès, i de Salvador.",
    },
    "Ocean Ecostructures": {
      role: "Treball de fi de grau",
      note: "Analítica al núvol i IA per a la biodiversitat marina: convertir les dades de seguiment dels esculls artificials en alguna cosa amb què un biòleg pugui actuar.",
    },
    "Universidad Alfonso X el Sabio": {
      role: "Grau en Enginyeria Matemàtica",
      note: "Estadística, optimització, aprenentatge automàtic, i prou programació per posar en marxa el que diuen les matemàtiques.",
    },
  },
  projects: {
    "tariff-to-erp": {
      description:
        "Els proveïdors envien tarifes en tots els formats. Això les llegeix, encreua 15.000 línies amb regles exactes i actualitza l'ERP amb un botó per desfer.",
    },
    "tariff-generator": {
      description:
        "Una marca d'il·luminació tenia els preus en sis fulls de càlcul. Ara un Excel i una pàgina fan les cinc tarifes, en dos idiomes i amb fotos.",
    },
    "claudia-valsells": {
      description:
        "La web d'una pintora on 273 obres s'apleguen en una sola pila i es reparteixen en una graella mentre fas scroll. Sense framework, i ella continua publicant des de WordPress.",
    },
    "personal-page": {
      title: "Aquesta pàgina",
      description: "La web que estàs llegint. Una pàgina, Inter, quatre línies i un efecte de text que es nega a marxar.",
    },
    "ocean-ecostructures-tfg": {
      title: "De la biodiversitat al balanç",
      description:
        "Un model que converteix les dades de biodiversitat dels esculls en euros, de cinc maneres, per a ports i marines. TFG amb Ocean Ecostructures.",
    },
    ticketator: {
      description:
        "Fes una foto al tiquet i oblida-te'n. L'n8n el llegeix, Firestore el guarda i Drive l'arxiva. Control de despeses per a qui odia controlar despeses.",
    },
    "testifier-ai": {
      description:
        "Fet per sobreviure a l'època d'exàmens: genera, corregeix i explica preguntes sobre IA i tecnologia. Un company d'estudi que mai es cansa de tu.",
    },
    "ww2-rag": {
      description:
        "Un chatbot amb generació augmentada per recuperació (RAG) sobre la Segona Guerra Mundial. Sobredimensionat per a una pregunta d'història, que era just la gràcia.",
    },
    melanomapp: {
      description:
        "Un classificador de lesions de la pell dins d'una app de Streamlit. Útil, una mica inquietant, i més precís del que tindria dret a ser.",
    },
    dumbnetflix: {
      description:
        "Netflix sense l'astúcia: les mateixes pel·lícules, sense reproducció automàtica, sense anuncis, sense ningú que et pregunti si encara hi ets.",
    },
    drawings: {
      title: "Galeria personal",
      year: "En curs",
      description: "Un projecte personal per crear una nova manera de mostrar el meu art i innovar en l'art de fer portfolios.",
    },
  },
  tags: {
    "No framework": "Sense framework",
    Modelling: "Modelització",
    Ecology: "Ecologia",
    Automation: "Automatització",
    Education: "Educació",
    Health: "Salut",
    Painting: "Pintura",
    Animation: "Animació",
  },
};
