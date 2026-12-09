/** One plane in the air, as `/api/planes` returns it. */
export type Plane = {
  hex: string;
  flight: string;
  type: string;
  lat: number;
  lon: number;
  /** Barometric altitude in feet. */
  alt: number;
  /** Ground speed in knots. */
  gs: number;
  /** Direction of travel, degrees clockwise from north. */
  track: number;
  /** Registration, when the feed knows it. */
  reg?: string;
  /** Climb rate in feet per minute; negative when descending. */
  climb?: number;
  /** [origin, destination]; null when unknown; missing while still being looked up. */
  route?: [string, string] | null;
};

const EARTH = 6371000;
const RAD = Math.PI / 180;

/** Distance in metres between two points. */
export function distance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const a =
    Math.sin(((lat2 - lat1) * RAD) / 2) ** 2 +
    Math.cos(lat1 * RAD) * Math.cos(lat2 * RAD) * Math.sin(((lon2 - lon1) * RAD) / 2) ** 2;
  return 2 * EARTH * Math.asin(Math.sqrt(a));
}

/** The point `metres` away from a point, heading `bearing` degrees. Flat-earth maths, fine at radar range. */
export function offset(lat: number, lon: number, bearing: number, metres: number): [number, number] {
  const dLat = (metres * Math.cos(bearing * RAD)) / 111320;
  const dLon = (metres * Math.sin(bearing * RAD)) / (111320 * Math.cos(lat * RAD));
  return [lat + dLat, lon + dLon];
}

/** Names for the type codes the feed sends most; anything else is shown as its code. */
const TYPES: Record<string, string> = {
  A19N: "Airbus A319neo", A20N: "Airbus A320neo", A21N: "Airbus A321neo", A318: "Airbus A318",
  A319: "Airbus A319", A320: "Airbus A320", A321: "Airbus A321", A332: "Airbus A330-200",
  A333: "Airbus A330-300", A339: "Airbus A330-900", A359: "Airbus A350-900", A35K: "Airbus A350-1000",
  A388: "Airbus A380", B38M: "Boeing 737 MAX 8", B733: "Boeing 737-300", B734: "Boeing 737-400",
  B737: "Boeing 737-700", B738: "Boeing 737-800", B739: "Boeing 737-900", B744: "Boeing 747-400",
  B748: "Boeing 747-8", B752: "Boeing 757-200", B763: "Boeing 767-300", B764: "Boeing 767-400",
  B772: "Boeing 777-200", B77L: "Boeing 777-200LR", B77W: "Boeing 777-300ER", B788: "Boeing 787-8",
  B789: "Boeing 787-9", B78X: "Boeing 787-10", AT72: "ATR 72", AT76: "ATR 72-600",
  CRJ9: "Bombardier CRJ-900", CRJX: "Bombardier CRJ-1000", E190: "Embraer 190", E195: "Embraer 195",
  E290: "Embraer E190-E2", E295: "Embraer E195-E2", BCS1: "Airbus A220-100", BCS3: "Airbus A220-300",
};

export const typeName = (code: string) => TYPES[code] ?? code;
