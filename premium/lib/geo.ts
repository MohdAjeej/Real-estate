/**
 * Geography helpers. Municipality centres are used only to frame the map
 * viewport; they are never shown as property markers.
 */
export type Bounds = { north: number; south: number; east: number; west: number };
export type Point = { lat: number; lng: number };

export const municipalities: Record<string, Point & { zoom: number }> = {
  Toronto: { lat: 43.6532, lng: -79.3832, zoom: 11 },
  Brampton: { lat: 43.7315, lng: -79.7624, zoom: 12 },
  Mississauga: { lat: 43.589, lng: -79.6441, zoom: 12 },
  Vaughan: { lat: 43.8361, lng: -79.4983, zoom: 12 },
  Markham: { lat: 43.8561, lng: -79.337, zoom: 12 },
  "Richmond Hill": { lat: 43.8828, lng: -79.4403, zoom: 12 },
  Oakville: { lat: 43.4675, lng: -79.6877, zoom: 12 },
  Burlington: { lat: 43.3255, lng: -79.799, zoom: 12 },
  Milton: { lat: 43.5183, lng: -79.8774, zoom: 12 },
  Pickering: { lat: 43.8384, lng: -79.0868, zoom: 12 },
  Ajax: { lat: 43.8509, lng: -79.0204, zoom: 13 },
  Whitby: { lat: 43.8975, lng: -78.9429, zoom: 12 },
  Oshawa: { lat: 43.8971, lng: -78.8658, zoom: 12 },
  Caledon: { lat: 43.8668, lng: -79.8578, zoom: 11 },
  Barrie: { lat: 44.3894, lng: -79.6903, zoom: 12 },
};
/** Google Places (New) type groups for the amenity layers. */
export const amenityTypes: Record<string, string[]> = {
  Schools: ["primary_school", "secondary_school", "school"],
  Hospitals: ["hospital"],
  Transit: ["train_station", "subway_station", "bus_station", "transit_station"],
  Parks: ["park"],
  Groceries: ["supermarket", "grocery_store"],
  Pharmacies: ["pharmacy"],
};
/** Default view: Brampton and the GTA. */
export const defaultView = { lat: 43.7251, lng: -79.7596, zoom: 10 };

export function parseBounds(q: Record<string, string>): Bounds | null {
  const n = Number(q.north), s = Number(q.south), e = Number(q.east), w = Number(q.west);
  if (![n, s, e, w].every(Number.isFinite)) return null;
  if (n < s || n > 90 || s < -90 || e > 180 || w < -180) return null;
  return { north: n, south: s, east: e, west: w };
}

/** Polygon from "lat,lng;lat,lng;..." (max 100 vertices). */
export function parsePolygon(s?: string): Point[] | null {
  if (!s) return null;
  const pts = s
    .split(";")
    .slice(0, 100)
    .map((p) => p.split(",").map(Number))
    .filter((p) => p.length === 2 && p.every(Number.isFinite) && Math.abs(p[0]) <= 90 && Math.abs(p[1]) <= 180)
    .map(([lat, lng]) => ({ lat, lng }));
  return pts.length >= 3 ? pts : null;
}

export function polygonBounds(poly: Point[]): Bounds {
  return {
    north: Math.max(...poly.map((p) => p.lat)),
    south: Math.min(...poly.map((p) => p.lat)),
    east: Math.max(...poly.map((p) => p.lng)),
    west: Math.min(...poly.map((p) => p.lng)),
  };
}

/** Ray casting point-in-polygon. */
export function inside(p: Point, poly: Point[]) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if (a.lng > p.lng !== b.lng > p.lng && p.lat < ((b.lat - a.lat) * (p.lng - a.lng)) / (b.lng - a.lng) + a.lat)
      hit = !hit;
  }
  return hit;
}

export function distanceKm(a: Point, b: Point) {
  const R = 6371, rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function radiusBounds(c: Point, km: number): Bounds {
  const dLat = km / 111.32, dLng = km / (111.32 * Math.cos((c.lat * Math.PI) / 180));
  return { north: c.lat + dLat, south: c.lat - dLat, east: c.lng + dLng, west: c.lng - dLng };
}

/**
 * Server-side geocoding with the Geocoding API. Requires GOOGLE_MAPS_SERVER_KEY
 * (an IP-restricted key, separate from the browser key). Returns null when not
 * configured or when the result is not precise enough to place a marker.
 */
export async function geocode(address: string) {
  const key = process.env.GOOGLE_MAPS_SERVER_KEY;
  if (!key) return null;
  const url =
    "https://maps.googleapis.com/maps/api/geocode/json?region=ca&components=country:CA&address=" +
    encodeURIComponent(address) +
    "&key=" +
    key;
  const r = await fetch(url, { signal: AbortSignal.timeout(10000) });
  if (!r.ok) return null;
  const body = await r.json();
  const hit = body?.results?.[0];
  if (body?.status !== "OK" || !hit) return null;
  const type = hit.geometry?.location_type as string;
  const accuracy =
    type === "ROOFTOP" ? "Rooftop" : type === "RANGE_INTERPOLATED" ? "Interpolated" : type === "GEOMETRIC_CENTER" ? "Postal" : "Municipality";
  return {
    lat: Number(hit.geometry.location.lat),
    lng: Number(hit.geometry.location.lng),
    accuracy,
    placeId: String(hit.place_id || ""),
    formattedAddress: String(hit.formatted_address || ""),
  };
}
