"use client";

import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { gameStyle } from "@/lib/useless/map-style";
import { distance, offset, typeName, type Plane } from "@/lib/useless/planes";
import { inventRoute } from "@/lib/useless/routes";
import type { WindowState } from "./window";

const BARCELONA = { lat: 41.39, lon: 2.17 };
const RINGS = [15000, 30000, 45000]; // metres
const POLL = 10_000;
const SLEEP_AFTER = 5 * 60_000;
const KNOT = 0.514444; // m/s
const FOOT = 0.0003048; // km

type Where = { lat: number; lon: number; mine: boolean };

/** A plane on the scope: its last report, when it came, and where we were drawing it then. */
type Blip = { plane: Plane; at: number; fromLat: number; fromLon: number };

/**
 * Where to draw a plane now. Between reports it keeps flying on its last
 * speed and heading; when a report lands it slides from where it was drawn
 * to where it really is, instead of jumping.
 */
function positionOf(b: Blip, now: number, still: boolean): [number, number] {
  if (still) return [b.plane.lat, b.plane.lon];
  const seconds = Math.min((now - b.at) / 1000, 30);
  const [lat, lon] = offset(b.plane.lat, b.plane.lon, b.plane.track, b.plane.gs * KNOT * seconds);
  const k = Math.min(1, seconds);
  return [b.fromLat + (lat - b.fromLat) * k, b.fromLon + (lon - b.fromLon) * k];
}

/** The side of the square the rings have to fit in. */
const fitOf = (el: HTMLElement) => Math.min(el.clientWidth, el.clientHeight * 1.05) || 400;

/** The view that fits the outer ring in the map, tilted like a game map. */
function viewOf(where: Where, el: HTMLElement) {
  const metresPerPixel = (2 * RINGS[2] * 1.1) / fitOf(el);
  const zoom = Math.log2((78271.5 * Math.cos((where.lat * Math.PI) / 180)) / metresPerPixel);
  return { center: [where.lon, where.lat] as [number, number], zoom, pitch: 40, bearing: 0 };
}

const km = (n: number) => (n < 10 ? n.toFixed(1) : String(Math.round(n)));
/** Feet to "km up". The feed can report a little below zero near the ground. */
const up = (feet: number) => Math.max(0, feet * FOOT).toFixed(1);
/** No `route` yet means the server is still looking it up; null means nobody knows, so we make one up. */
const routeOf = (p: Plane) => (p.route === undefined ? "…" : (p.route ?? inventRoute(p.hex)).join(" → "));
const COMPASS = ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"];
const heading = (track: number) => COMPASS[Math.round(track / 45) % 8];
const climbing = (rate = 0) => (rate > 300 ? "climbing" : rate < -300 ? "descending" : "level");

/** Where a plane was drawn in the last frame, for finding the one under the pointer. */
type Spot = { hex: string; x: number; y: number };

/**
 * The flight radar: a real map centred on the visitor (or Barcelona, if they
 * keep their location), radar rings and a sweep drawn over it, and the planes
 * in the air within about 45 km, refreshed every 10 seconds.
 */
export default function Radar({ visible }: WindowState) {
  const holder = useRef<HTMLDivElement>(null);
  const scope = useRef<HTMLCanvasElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const blips = useRef(new Map<string, Blip>());
  const hovered = useRef<string | null>(null);
  const spots = useRef<Spot[]>([]);
  const card = useRef<HTMLDivElement>(null);
  const lastPoll = useRef(0);
  const placed = useRef<Where | null>(null);

  const [where, setWhere] = useState<Where | null>(null);
  const [planes, setPlanes] = useState<Plane[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [asleep, setAsleep] = useState(false);
  const [listOpen, setListOpen] = useState(false);
  const [pointed, setPointed] = useState<string | null>(null);

  // Ask for the location; any refusal, timeout or missing API means Barcelona.
  const locate = useCallback(() => {
    const place = (w: Where) => {
      // The same answer again (a retry that changes nothing) keeps what is on the scope.
      const p = placed.current;
      if (p && p.lat === w.lat && p.lon === w.lon && p.mine === w.mine) return setWhere(p);
      placed.current = w;
      blips.current = new Map();
      lastPoll.current = 0;
      setPlanes(null);
      setWhere(w);
    };
    const barcelona = () => place({ ...BARCELONA, mine: false });
    setWhere(null);
    if (!navigator.geolocation) return barcelona();
    navigator.geolocation.getCurrentPosition(
      // Two decimals is about a kilometre: all the radar needs, and all the server gets.
      (p) => place({ lat: Math.round(p.coords.latitude * 100) / 100, lon: Math.round(p.coords.longitude * 100) / 100, mine: true }),
      barcelona,
      { timeout: 10_000, maximumAge: 600_000 },
    );
  }, []);
  useEffect(locate, [locate]);

  // The map, made once the first position is known and moved for later ones.
  useEffect(() => {
    if (!where) return;
    const view = viewOf(where, holder.current!);
    if (map.current) map.current.jumpTo(view);
    else {
      const m = new maplibregl.Map({
        container: holder.current!,
        style: gameStyle,
        attributionControl: false,
        minZoom: 4,
        maxZoom: 15,
        ...view,
      });
      // Growing or shrinking the window keeps the same piece of map in it.
      let fit = fitOf(holder.current!);
      m.on("resize", () => {
        const next = fitOf(holder.current!);
        m.setZoom(m.getZoom() + Math.log2(next / fit));
        fit = next;
      });
      map.current = m;
    }
  }, [where]);
  useEffect(
    () => () => {
      map.current?.remove();
      map.current = null;
    },
    [],
  );

  // Planes, every 10 seconds while someone can see them.
  useEffect(() => {
    if (!where || !visible || asleep) return;
    let gone = false;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      lastPoll.current = Date.now();
      try {
        const res = await fetch(`/api/planes?lat=${where.lat}&lon=${where.lon}`);
        if (!res.ok) throw new Error(String(res.status));
        const data = (await res.json()) as { planes: Plane[] };
        if (gone) return;
        const now = Date.now();
        const next = new Map<string, Blip>();
        for (const plane of data.planes) {
          const old = blips.current.get(plane.hex);
          const [fromLat, fromLon] = old ? positionOf(old, now, false) : [plane.lat, plane.lon];
          next.set(plane.hex, { plane, at: now, fromLat, fromLon });
        }
        blips.current = next;
        setPlanes(data.planes);
        setFailed(false);
      } catch {
        if (!gone) setFailed(true);
      }
      if (!gone) timer = setTimeout(poll, POLL);
    };
    timer = setTimeout(poll, Math.max(0, POLL - (Date.now() - lastPoll.current)));
    return () => {
      gone = true;
      clearTimeout(timer);
    };
  }, [where, visible, asleep]);

  // Nobody watches a radar for more than five minutes; stop asking the feed.
  useEffect(() => {
    if (asleep) return;
    const timer = setTimeout(() => setAsleep(true), SLEEP_AFTER);
    return () => clearTimeout(timer);
  }, [asleep]);

  // The scope, redrawn every frame so it follows the map and the planes glide.
  useEffect(() => {
    if (!where || !visible) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const frame = () => {
      if (map.current) {
        draw(scope.current!, map.current, where, blips.current, hovered.current, still, spots.current);
        moveCard(card.current, scope.current!, spots.current.find((s) => s.hex === hovered.current));
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [where, visible]);

  const rows = useMemo(() => {
    if (!planes || !where) return [];
    return planes
      .map((p) => ({ p, away: distance(where.lat, where.lon, p.lat, p.lon) / 1000 }))
      .sort((a, b) => a.away - b.away);
  }, [planes, where]);
  const closest = rows[0];

  // The plane under the pointer (or the finger), if one is within reach.
  const point = (e: React.MouseEvent, reach: number) => {
    const box = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - box.left;
    const y = e.clientY - box.top;
    let hex: string | null = null;
    for (const s of spots.current) {
      const d = Math.hypot(s.x - x, s.y - y);
      if (d < reach) [hex, reach] = [s.hex, d];
    }
    hovered.current = hex;
    setPointed(hex);
  };
  const shown = pointed ? rows.find((r) => r.p.hex === pointed) : undefined;

  return (
    <div className="radar">
      <div
        className={`radar-map${shown ? " is-pointing" : ""}`}
        onPointerMove={(e) => e.pointerType === "mouse" && point(e, 18)}
        onPointerLeave={(e) => e.pointerType === "mouse" && point(e, 0)}
        // A finger has no hover, and the map swallows the click a tap would make.
        onPointerUp={(e) => e.pointerType !== "mouse" && point(e, 28)}
      >
        <div ref={holder} className="radar-holder" />
        <canvas ref={scope} className="radar-scope" />
        {shown && (
          <div ref={card} className="radar-card">
            <div className="font-bold text-[15px]">{shown.p.flight || shown.p.hex.toUpperCase()}</div>
            <div className="soft">{[typeName(shown.p.type), shown.p.reg].filter(Boolean).join(" · ")}</div>
            <div className="mt-1.5">{routeOf(shown.p)}</div>
            <div>
              {km(shown.away)} km away · {up(shown.p.alt)} km up
            </div>
            <div>
              {Math.round(shown.p.gs * 1.852)} km/h · heading {heading(shown.p.track)} · {climbing(shown.p.climb)}
            </div>
          </div>
        )}
        {where && (
          <button
            type="button"
            className="radar-btn radar-recentre label"
            onClick={() => map.current?.easeTo(viewOf(where, holder.current!))}
          >
            Recentre
          </button>
        )}
        <div className="radar-credit">
          <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap</a>
          {" · "}
          <a href="https://openfreemap.org" target="_blank" rel="noopener noreferrer">OpenFreeMap</a>
          {" · "}
          <a href="https://adsb.lol" target="_blank" rel="noopener noreferrer">adsb.lol</a>
        </div>
        {!where && (
          <div className="radar-note">
            <p className="label">Waiting for your location</p>
          </div>
        )}
        {where && asleep && (
          <div className="radar-note">
            <div>
              <p className="label mb-3">Went to sleep after 5 minutes</p>
              <button type="button" className="radar-btn label" onClick={() => setAsleep(false)}>
                Wake up
              </button>
            </div>
          </div>
        )}
      </div>

      {/* The bar under the map, and the list that slides up out of it. */}
      <div className="radar-side">
        <div className={`radar-drawer${listOpen ? " is-open" : ""}`} aria-hidden={!listOpen}>
          <div>
            <ul className="radar-list">
              {rows.map(({ p, away }) => (
                <li
                  key={p.hex}
                  className="radar-row"
                  onMouseEnter={() => (hovered.current = p.hex)}
                  onMouseLeave={() => (hovered.current = null)}
                >
                  <div>
                    <span>
                      <b>{p.flight || p.hex.toUpperCase()}</b> <span className="soft">{typeName(p.type)}</span>
                    </span>
                    <span className="shrink-0">{km(away)} km away</span>
                  </div>
                  <div>
                    <span>{routeOf(p)}</span>
                    <span className="soft shrink-0">{up(p.alt)} km up</span>
                  </div>
                </li>
              ))}
            </ul>
            <p className="radar-foot soft">Routes are shown when known, otherwise invented.</p>
          </div>
        </div>

        <div className="radar-head">
          <div className="min-w-0">
            <div className="label soft flex flex-wrap items-center gap-x-3 gap-y-1">
              {!where ? (
                <span>Looking up</span>
              ) : (
                <>
                  <span>
                    {where.mine ? "Above you" : "Location off, showing Barcelona"}
                    {planes && ` · ${planes.length} ${planes.length === 1 ? "plane" : "planes"} within 45 km`}
                  </span>
                  {!where.mine && (
                    <button type="button" className="radar-btn label" onClick={locate}>
                      Try again
                    </button>
                  )}
                </>
              )}
            </div>
            {closest && (
              <p className="mt-1.5 font-bold text-[15px] leading-snug">
                Closest: {closest.p.flight || closest.p.hex.toUpperCase()}
                {closest.p.type && `, ${typeName(closest.p.type)}`}, {km(closest.away)} km away, {up(closest.p.alt)} km up
              </p>
            )}
            {failed && !planes && <p className="mt-1.5 text-[13px]">No signal from the plane feed. Trying again every 10 seconds.</p>}
            {planes && rows.length === 0 && <p className="mt-1.5 text-[13px]">Nothing overhead right now.</p>}
          </div>
          {rows.length > 0 && (
            <button
              type="button"
              className="radar-btn label shrink-0"
              aria-expanded={listOpen}
              onClick={() => setListOpen(!listOpen)}
            >
              {listOpen ? "Hide list ↓" : "All planes ↑"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/** Keeps the info card next to its plane, on whichever side has room. */
function moveCard(card: HTMLElement | null, canvas: HTMLCanvasElement, spot: Spot | undefined) {
  if (!card) return;
  if (!spot) {
    card.style.visibility = "hidden";
    return;
  }
  let x = spot.x + 18;
  let y = spot.y + 18;
  if (x + card.offsetWidth > canvas.clientWidth - 8) x = spot.x - 18 - card.offsetWidth;
  if (y + card.offsetHeight > canvas.clientHeight - 8) y = spot.y - 18 - card.offsetHeight;
  card.style.transform = `translate(${Math.max(8, x)}px, ${Math.max(8, y)}px)`;
  card.style.visibility = "visible";
}

function draw(
  canvas: HTMLCanvasElement,
  map: maplibregl.Map,
  where: Where,
  blips: Map<string, Blip>,
  hovered: string | null,
  still: boolean,
  spots: Spot[],
) {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  const g = canvas.getContext("2d")!;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, w, h);
  g.lineJoin = "round";
  g.font = "700 11px Inter, system-ui, sans-serif";

  const at = (lat: number, lon: number) => map.project([lon, lat]);
  const around = (bearing: number, metres: number) => at(...offset(where.lat, where.lon, bearing, metres));
  const now = Date.now();
  const me = at(where.lat, where.lon);

  // Text and lines sit on a coloured map, so everything white gets a dark edge.
  const text = (s: string, x: number, y: number) => {
    g.lineWidth = 3;
    g.strokeStyle = "rgba(0,0,0,.75)";
    g.strokeText(s, x, y);
    g.fillStyle = "#fff";
    g.fillText(s, x, y);
  };

  // Rings: circles on the ground, so the map's tilt squashes them with it.
  for (const r of RINGS) {
    g.beginPath();
    for (let b = 0; b <= 360; b += 5) {
      const p = around(b, r);
      if (b === 0) g.moveTo(p.x, p.y);
      else g.lineTo(p.x, p.y);
    }
    g.lineWidth = 3.5;
    g.strokeStyle = "rgba(0,0,0,.4)";
    g.stroke();
    g.lineWidth = 1.25;
    g.strokeStyle = "#fff";
    g.stroke();
    const top = around(0, r);
    text(`${r / 1000} km`, top.x + 5, top.y - 5);
  }

  // The sweep: a leading line with a wedge fading out behind it.
  if (!still) {
    const angle = ((now % 5000) / 5000) * 360;
    const reach = RINGS[2];
    for (let i = 0; i < 14; i++) {
      const a = around(angle - i * 4, reach);
      const b = around(angle - (i + 1) * 4, reach);
      g.beginPath();
      g.moveTo(me.x, me.y);
      g.lineTo(a.x, a.y);
      g.lineTo(b.x, b.y);
      g.closePath();
      g.fillStyle = `rgba(255,255,255,${0.32 * (1 - i / 14)})`;
      g.fill();
    }
    const edge = around(angle, reach);
    g.beginPath();
    g.moveTo(me.x, me.y);
    g.lineTo(edge.x, edge.y);
    g.lineWidth = 1.5;
    g.strokeStyle = "#fff";
    g.stroke();
  }

  // The visitor.
  g.beginPath();
  g.arc(me.x, me.y, 5.5, 0, Math.PI * 2);
  g.fillStyle = "#fff";
  g.fill();
  g.lineWidth = 2.5;
  g.strokeStyle = "#111";
  g.stroke();

  // Planes: an arrow pointing where the plane is heading, as the map shows it.
  // A callsign is only written where it does not run into one already written.
  const labels: { s: string; x: number; y: number; hot: boolean }[] = [];
  spots.length = 0;
  for (const b of blips.values()) {
    const [lat, lon] = positionOf(b, now, still);
    const p = at(lat, lon);
    spots.push({ hex: b.plane.hex, x: p.x, y: p.y });
    const ahead = at(...offset(lat, lon, b.plane.track, 2000));
    const hot = hovered === b.plane.hex;
    const s = hot ? 14 : 9;
    g.save();
    g.translate(p.x, p.y);
    g.rotate(Math.atan2(ahead.y - p.y, ahead.x - p.x));
    g.beginPath();
    g.moveTo(s, 0);
    g.lineTo(-s * 0.8, s * 0.72);
    g.lineTo(-s * 0.35, 0);
    g.lineTo(-s * 0.8, -s * 0.72);
    g.closePath();
    g.lineWidth = hot ? 5 : 3.5;
    g.strokeStyle = "#111";
    g.stroke();
    g.fillStyle = "#fff";
    g.fill();
    g.restore();
    labels.push({ s: b.plane.flight || b.plane.hex.toUpperCase(), x: p.x + s + 4, y: p.y + 4, hot });
  }
  const taken: { x: number; y: number; w: number }[] = [];
  for (const l of labels.sort((a, b) => Number(b.hot) - Number(a.hot))) {
    const lw = g.measureText(l.s).width;
    if (taken.some((t) => l.x < t.x + t.w + 4 && t.x < l.x + lw + 4 && Math.abs(l.y - t.y) < 13)) continue;
    taken.push({ x: l.x, y: l.y, w: lw });
    text(l.s, l.x, l.y);
  }
}
