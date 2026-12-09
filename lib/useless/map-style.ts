import type { StyleSpecification, ExpressionSpecification } from "maplibre-gl";

/**
 * The radar's map: real OpenStreetMap data (served by OpenFreeMap, no key)
 * drawn like the map screen of an open-world game. Flat colour blocks, thick
 * pale roads with a dark edge, orange motorways, few labels, no 3D.
 */

const WATER = "#3c8fdc";
const EDGE = "#26262b";
const ROAD = "#fff6dc";

/** Line width that grows with zoom: `at10` pixels at zoom 10. */
const width = (at10: number): ExpressionSpecification => [
  "interpolate", ["exponential", 1.6], ["zoom"], 5, at10 * 0.25, 10, at10, 15, at10 * 6,
];

const road = (classes: string[]): ExpressionSpecification => [
  "all", ["==", ["geometry-type"], "LineString"], ["in", ["get", "class"], ["literal", classes]],
];

const name: ExpressionSpecification = ["coalesce", ["get", "name:latin"], ["get", "name"]];

export const gameStyle: StyleSpecification = {
  version: 8,
  glyphs: "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
  sources: {
    osm: { type: "vector", url: "https://tiles.openfreemap.org/planet" },
  },
  layers: [
    { id: "land", type: "background", paint: { "background-color": "#d6cfb4" } },
    {
      id: "landcover", type: "fill", source: "osm", "source-layer": "landcover",
      paint: {
        "fill-color": [
          "match", ["get", "class"],
          "wood", "#6fa257", "grass", "#a4c877", "farmland", "#dcd6a6",
          "sand", "#ecdc9f", "ice", "#f1f5f6", "wetland", "#8fbfa0",
          "#d6cfb4",
        ],
      },
    },
    {
      id: "landuse", type: "fill", source: "osm", "source-layer": "landuse",
      filter: ["in", ["get", "class"], ["literal", ["residential", "industrial", "commercial", "retail"]]],
      paint: { "fill-color": ["match", ["get", "class"], "residential", "#c5bda4", "#b2ab98"] },
    },
    { id: "park", type: "fill", source: "osm", "source-layer": "park", paint: { "fill-color": "#86bb5c" } },
    { id: "water", type: "fill", source: "osm", "source-layer": "water", paint: { "fill-color": WATER } },
    {
      id: "waterway", type: "line", source: "osm", "source-layer": "waterway", minzoom: 9,
      paint: { "line-color": WATER, "line-width": width(1) },
    },
    {
      id: "airfield", type: "fill", source: "osm", "source-layer": "aeroway",
      filter: ["==", ["geometry-type"], "Polygon"],
      paint: { "fill-color": "#9c9a92" },
    },
    {
      id: "runway", type: "line", source: "osm", "source-layer": "aeroway",
      filter: ["all", ["==", ["geometry-type"], "LineString"], ["==", ["get", "class"], "runway"]],
      paint: { "line-color": "#3d3d42", "line-width": width(3) },
    },
    {
      id: "building", type: "fill", source: "osm", "source-layer": "building", minzoom: 13,
      paint: { "fill-color": "#aba48f" },
    },
    {
      id: "rail", type: "line", source: "osm", "source-layer": "transportation", minzoom: 10,
      filter: road(["rail"]),
      paint: { "line-color": "#55555c", "line-width": width(0.5), "line-dasharray": [4, 3] },
    },
    {
      id: "street-edge", type: "line", source: "osm", "source-layer": "transportation", minzoom: 11,
      filter: road(["minor", "service", "tertiary"]),
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": EDGE, "line-width": width(1.2) },
    },
    {
      id: "street", type: "line", source: "osm", "source-layer": "transportation", minzoom: 11,
      filter: road(["minor", "service", "tertiary"]),
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": ROAD, "line-width": width(0.7) },
    },
    {
      id: "main-edge", type: "line", source: "osm", "source-layer": "transportation", minzoom: 7,
      filter: road(["trunk", "primary", "secondary"]),
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": EDGE, "line-width": width(2.6) },
    },
    {
      id: "main", type: "line", source: "osm", "source-layer": "transportation", minzoom: 7,
      filter: road(["trunk", "primary", "secondary"]),
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": ROAD, "line-width": width(1.7) },
    },
    {
      id: "motorway-edge", type: "line", source: "osm", "source-layer": "transportation",
      filter: road(["motorway"]),
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": EDGE, "line-width": width(3.6) },
    },
    {
      id: "motorway", type: "line", source: "osm", "source-layer": "transportation",
      filter: road(["motorway"]),
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": "#f2a72a", "line-width": width(2.4) },
    },
    {
      id: "border", type: "line", source: "osm", "source-layer": "boundary",
      filter: ["all", ["==", ["get", "admin_level"], 2], ["!=", ["get", "maritime"], 1]],
      paint: { "line-color": EDGE, "line-width": 1.5, "line-dasharray": [3, 2] },
    },
    {
      id: "airport-label", type: "symbol", source: "osm", "source-layer": "aerodrome_label", minzoom: 8,
      filter: ["has", "iata"],
      layout: { "text-field": ["get", "iata"], "text-font": ["Noto Sans Bold"], "text-size": 13, "text-letter-spacing": 0.08 },
      paint: { "text-color": ROAD, "text-halo-color": "#3d3d42", "text-halo-width": 2 },
    },
    {
      id: "place", type: "symbol", source: "osm", "source-layer": "place",
      filter: [
        "any",
        ["==", ["get", "class"], "city"],
        ["all", ["==", ["get", "class"], "town"], [">=", ["zoom"], 8]],
        ["all", ["==", ["get", "class"], "village"], [">=", ["zoom"], 11]],
      ],
      layout: {
        "text-field": name,
        "text-font": ["Noto Sans Bold"],
        "text-transform": "uppercase",
        "text-letter-spacing": 0.06,
        "text-max-width": 7,
        "text-size": ["match", ["get", "class"], "city", 15, "town", 12, 10],
        "symbol-sort-key": ["coalesce", ["get", "rank"], 99],
      },
      paint: { "text-color": "#1c1c20", "text-halo-color": ROAD, "text-halo-width": 1.6 },
    },
  ],
};
