/**
 * Made-up routes for planes whose real one is unknown. Real places only, in
 * pairings no airline would fly: a short hop between two Catalan towns, or a
 * small town paired with the far end of the world. They are shown exactly like
 * real routes; the pairing is the tell.
 */

const NEAR = [
  "Cardedeu", "Igualada", "Sant Cugat", "Sabadell", "Vic", "Manlleu", "Terrassa", "Granollers",
  "Mollet del Vallès", "Olot", "Berga", "Ripoll", "Puigcerdà", "Tàrrega", "Cervera", "Valls",
  "Tortosa", "Amposta", "Figueres", "Banyoles", "Blanes", "Calella", "Mataró", "Sitges",
  "Vilafranca del Penedès", "Martorell", "Manresa", "Solsona", "La Seu d'Urgell", "Balaguer",
  "Mollerussa", "Tremp", "Sort", "Cadaqués", "Palafrugell", "Sant Celoni", "La Garriga",
  "Castellar del Vallès", "Rubí", "Cerdanyola", "Montcada i Reixac", "Arenys de Mar",
  "Vilanova i la Geltrú", "El Vendrell", "Montblanc", "Gandesa", "Falset", "Camprodon", "Besalú",
  "Sant Sadurní d'Anoia",
];

const FAR = [
  "Tristan da Cunha", "Madagascar", "Ulaanbaatar", "Ushuaia", "Longyearbyen", "Timbuktu",
  "Kathmandu", "Easter Island", "Pitcairn Island", "Nuuk", "Vladivostok", "Yakutsk", "Tuvalu",
  "Kiribati", "Samarkand", "Zanzibar", "Punta Arenas", "Tasmania", "Fiji", "Lhasa",
  "Ouagadougou", "Djibouti", "Saint Helena", "The Faroe Islands", "Kamchatka",
  "The Galápagos", "Papua New Guinea", "Tonga", "Samoa", "Novosibirsk", "Alice Springs",
  "Iqaluit", "Anchorage", "Honolulu", "Vanuatu", "Socotra", "Mauritius", "Windhoek", "La Paz",
  "Thimphu", "Murmansk", "McMurdo Station", "Tahiti", "Bora Bora", "Bishkek", "Nouakchott",
  "Dushanbe", "Kerguelen", "Ittoqqortoormiit", "Christmas Island",
];

/** A stable number from a plane's hex id, so its made-up route never changes. */
function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

export function inventRoute(hex: string): [string, string] {
  const h = hash(hex);
  const near = NEAR[h % NEAR.length];
  const far = FAR[(h >>> 8) % FAR.length];
  const kind = (h >>> 20) % 10;
  if (kind < 4) {
    // A hop to the next town over. The offset is never 0, so the two differ.
    const other = NEAR[(h + 1 + ((h >>> 12) % (NEAR.length - 1))) % NEAR.length];
    return [near, other];
  }
  return kind < 7 ? [near, far] : [far, near];
}
