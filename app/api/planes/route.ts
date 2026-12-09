import { NextResponse, type NextRequest } from "next/server";
import type { Plane } from "@/lib/useless/planes";

/**
 * Planes in the air around a point, for the flight radar window.
 *
 * The free ADS-B feeds send no CORS header, so the browser cannot call them;
 * this route does. Positions come from adsb.lol, with adsb.fi as a backup, and
 * routes (by callsign) from adsbdb. Coordinates arrive already rounded to two
 * decimals (about 1 km) and nothing is stored.
 */

const RADIUS_NM = 25; // about 46 km
const MAX_PLANES = 60;
const LOOKUPS_PER_REQUEST = 8;

type Raw = {
  hex?: string;
  flight?: string;
  r?: string;
  t?: string;
  desc?: string;
  lat?: number;
  lon?: number;
  alt_baro?: number | string;
  gs?: number;
  track?: number;
  baro_rate?: number;
  geom_rate?: number;
};

async function getJson(url: string, ms: number) {
  const res = await fetch(url, {
    signal: AbortSignal.timeout(ms),
    cache: "no-store",
    headers: { accept: "application/json" },
  });
  return { status: res.status, body: res.ok ? await res.json() : null };
}

async function aircraft(lat: number, lon: number): Promise<Raw[]> {
  try {
    const { body } = await getJson(`https://api.adsb.lol/v2/point/${lat}/${lon}/${RADIUS_NM}`, 5000);
    if (body) return body.ac ?? [];
  } catch {}
  const { body } = await getJson(`https://opendata.adsb.fi/api/v2/lat/${lat}/lon/${lon}/dist/${RADIUS_NM}`, 5000);
  if (!body) throw new Error("no feed");
  return body.aircraft ?? body.ac ?? [];
}

/** Routes by callsign; null means "looked up, unknown". Lives as long as the server instance. */
const routes = new Map<string, [string, string] | null>();
/** Lookups that got no answer at all. After two, the route counts as unknown. */
const misses = new Map<string, number>();

async function lookUp(callsign: string) {
  try {
    const { status, body } = await getJson(`https://api.adsbdb.com/v0/callsign/${callsign}`, 2500);
    const r = body?.response?.flightroute;
    const from = r?.origin?.municipality;
    const to = r?.destination?.municipality;
    if (from && to) routes.set(callsign, [from, to]);
    else if (body || status === 404) routes.set(callsign, null);
    else throw new Error(String(status));
  } catch {
    // A timeout is not an answer: try once more on a later request, then give up.
    const n = (misses.get(callsign) ?? 0) + 1;
    if (n < 2) misses.set(callsign, n);
    else {
      misses.delete(callsign);
      routes.set(callsign, null);
    }
  }
}

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const lat = Math.round(Number(q.get("lat")) * 100) / 100;
  const lon = Math.round(Number(q.get("lon")) * 100) / 100;
  if (!q.get("lat") || !q.get("lon") || !(Math.abs(lat) <= 90) || !(Math.abs(lon) <= 180)) {
    return NextResponse.json({ error: "lat and lon are required" }, { status: 400 });
  }

  let raw: Raw[];
  try {
    raw = await aircraft(lat, lon);
  } catch {
    return NextResponse.json({ error: "no feed" }, { status: 502 });
  }

  const flying = raw
    .filter((a) => a.hex && typeof a.lat === "number" && typeof a.lon === "number" && typeof a.alt_baro === "number")
    .slice(0, MAX_PLANES);

  // Only airline-style callsigns (three letters, then a number) have routes.
  const callsigns = flying.map((a) => (a.flight ?? "").trim().toUpperCase());
  if (routes.size > 5000) routes.clear();
  const unknown = [...new Set(callsigns.filter((c) => /^[A-Z]{3}\d[A-Z0-9]{0,4}$/.test(c) && !routes.has(c)))];
  await Promise.all(unknown.slice(0, LOOKUPS_PER_REQUEST).map(lookUp));

  const planes: Plane[] = flying.map((a, i) => {
    const flight = callsigns[i];
    const airline = /^[A-Z]{3}\d[A-Z0-9]{0,4}$/.test(flight);
    const plane: Plane = {
      hex: a.hex!,
      flight,
      type: a.desc || a.t || "",
      lat: a.lat!,
      lon: a.lon!,
      alt: a.alt_baro as number,
      gs: a.gs ?? 0,
      track: a.track ?? 0,
      reg: a.r,
      climb: a.baro_rate ?? a.geom_rate,
    };
    // No `route` key at all means the lookup has not happened yet.
    if (!airline) plane.route = null;
    else if (routes.has(flight)) plane.route = routes.get(flight)!;
    return plane;
  });

  return NextResponse.json(
    { planes },
    { headers: { "Cache-Control": "public, s-maxage=10, stale-while-revalidate=30" } },
  );
}
