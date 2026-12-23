import { createHash } from "node:crypto";
import { db, site } from "./db";
import { where } from "./search";
import { Prisma } from "@prisma/client";
import { parseBounds, parsePolygon, polygonBounds, inside, distanceKm, radiusBounds, amenityTypes, type Point } from "./geo";
import { mapCacheGet, mapCacheSet } from "./map-cache";
export { amenityTypes };

/**
 * Map rules:
 * - Only published, non-demo listings with stored coordinates can be plotted.
 * - Hidden locations never appear in results, counts, or clusters.
 * - Approximate locations are rounded before they leave the server.
 */
export function mapWhere(q: Record<string, string>): Prisma.PropertyWhereInput {
  const base = where(q);
  const extra: Prisma.PropertyWhereInput[] = [{ lat: { not: null } }, { lng: { not: null } }, { demo: false }];
  const poly = parsePolygon(q.polygon);
  const b = poly ? polygonBounds(poly) : parseBounds(q);
  if (b) {
    extra.push({ lat: { gte: b.south, lte: b.north } });
    extra.push(b.west <= b.east ? { lng: { gte: b.west, lte: b.east } } : { OR: [{ lng: { gte: b.west } }, { lng: { lte: b.east } }] });
  }
  return { ...base, AND: [...((base.AND as Prisma.PropertyWhereInput[]) || []), ...extra] };
}

const card = {
  id: true,
  slug: true,
  title: true,
  address: true,
  city: true,
  area: true,
  postal: true,
  type: true,
  purpose: true,
  status: true,
  price: true,
  beds: true,
  baths: true,
  size: true,
  parking: true,
  photos: true,
  lat: true,
  lng: true,
  openAt: true,
  created: true,
  demo: true,
  mls: true,
  attribution: true,
  listingBrokerage: true,
} as const;

type Card = Prisma.PropertyGetPayload<{ select: typeof card }>;
type MapDbMarker = {
  id: string;
  slug: string | null;
  lat: number;
  lng: number;
  price: number | string | null;
  purpose: string | null;
  status: string | null;
  count: number;
  approximate: boolean;
};
type MapClusterInput = Pick<Card, "id" | "slug" | "lat" | "lng" | "purpose" | "status"> & { price: number | Prisma.Decimal };

export async function hiddenIds(ids: string[]) {
  if (!ids.length) return new Set<string>();
  const rows = await db.propertyLocation.findMany({ where: { site, propertyId: { in: ids }, display: "Hidden" }, select: { propertyId: true } });
  return new Set(rows.map((r) => r.propertyId));
}

let spatialSchema: Promise<{ postgis: boolean; geom: boolean }> | undefined;
async function spatialCapabilities() {
  spatialSchema ??= db.$queryRaw<{ postgis: boolean; geom: boolean }[]>`
    SELECT
      EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'postgis') AS postgis,
      EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = current_schema() AND table_name = 'Property' AND column_name = 'geom'
      ) AS geom
  `.then((rows) => rows[0] || { postgis: false, geom: false }).catch(() => ({ postgis: false, geom: false }));
  return spatialSchema;
}

function queryConditions(q: Record<string, string>, postgis: boolean, geom: boolean) {
  const conditions: Prisma.Sql[] = [
    Prisma.sql`p."site" = ${site}`,
    Prisma.sql`p."deleted" IS NULL`,
    Prisma.sql`p."status" = ${["Sold", "Leased", "Pending"].includes(q.status) ? q.status : "Active"}`,
    Prisma.sql`p."demo" = FALSE`,
    Prisma.sql`p."lat" IS NOT NULL AND p."lng" IS NOT NULL`,
    Prisma.sql`NOT EXISTS (
      SELECT 1 FROM "PropertyLocation" hidden
      WHERE hidden."site" = p."site" AND hidden."propertyId" = p."id" AND hidden."display" = 'Hidden'
    )`,
  ];

  if (q.q?.trim()) {
    const term = `%${q.q.trim().slice(0, 100)}%`;
    conditions.push(Prisma.sql`(
      p."address" ILIKE ${term} OR p."title" ILIKE ${term} OR p."city" ILIKE ${term}
      OR p."postal" ILIKE ${term} OR p."area" ILIKE ${term} OR p."mls" ILIKE ${term}
    )`);
  }
  for (const key of ["city", "purpose", "type", "area", "postal", "mls"] as const) {
    if (q[key]) conditions.push(Prisma.sql`p.${Prisma.raw(`"${key}"`)} = ${q[key]}`);
  }
  for (const key of ["luxury", "featured", "garage", "basement", "furnished"] as const) {
    if (q[key]) conditions.push(Prisma.sql`p.${Prisma.raw(`"${key}"`)} = TRUE`);
  }
  if (q.open) conditions.push(Prisma.sql`p."openAt" >= NOW()`);
  if (q.new) conditions.push(Prisma.sql`p."created" >= ${new Date(Date.now() - 7 * 86400000)}`);
  if (q.amenities) {
    const items = q.amenities.split(",").map((x) => x.trim()).filter(Boolean);
    if (items.length) conditions.push(Prisma.sql`p."amenities" @> ARRAY[${Prisma.join(items)}]::text[]`);
  }
  for (const key of ["min", "max", "beds", "baths", "parking", "size", "age"] as const) {
    const value = Number(q[key]);
    if (!q[key] || !Number.isFinite(value)) continue;
    const column = key === "min" || key === "max" ? "price" : key;
    const operator = key === "max" || key === "age" ? Prisma.sql`<=` : Prisma.sql`>=`;
    conditions.push(Prisma.sql`p.${Prisma.raw(`"${column}"`)} ${operator} ${Math.min(1e9, Math.max(0, value))}`);
  }

  const poly = parsePolygon(q.polygon);
  const bounds = poly ? polygonBounds(poly) : parseBounds(q);
  if (bounds) {
    conditions.push(Prisma.sql`p."lat" >= ${bounds.south} AND p."lat" <= ${bounds.north}`);
    conditions.push(
      bounds.west <= bounds.east
        ? Prisma.sql`p."lng" >= ${bounds.west} AND p."lng" <= ${bounds.east}`
        : Prisma.sql`(p."lng" >= ${bounds.west} OR p."lng" <= ${bounds.east})`,
    );
  }
  if (poly && postgis) {
    const points = [...poly, poly[0]].map((point) => `${point.lng} ${point.lat}`).join(", ");
    const wkt = `POLYGON((${points}))`;
    const point = geom
      ? Prisma.sql`p."geom"::geometry`
      : Prisma.sql`ST_SetSRID(ST_MakePoint(p."lng", p."lat"), 4326)`;
    if (geom) conditions.push(Prisma.sql`p."geom" && ST_GeogFromText(${wkt})`);
    conditions.push(
      Prisma.sql`ST_Covers(
        ST_GeomFromText(${wkt}, 4326),
        ${point}
      )`,
    );
  }
  return { conditions, poly, bounds };
}

function orderSql(sort?: string) {
  if (sort === "Lowest") return Prisma.sql`p."price" ASC, p."id" ASC`;
  if (sort === "Highest") return Prisma.sql`p."price" DESC, p."id" ASC`;
  return Prisma.sql`p."created" DESC, p."id" ASC`;
}

function priceMarker(row: MapClusterInput, approximate: boolean) {
  return {
    id: row.id,
    slug: row.slug,
    lat: approximate ? Math.round(row.lat! * 100) / 100 : row.lat!,
    lng: approximate ? Math.round(row.lng! * 100) / 100 : row.lng!,
    approximate,
    price: Number(row.price),
    purpose: row.purpose,
    status: row.status,
    count: 1,
  };
}

function publicCard(row: Card, approximate: boolean) {
  return {
    ...row,
    lat: approximate ? Math.round(row.lat! * 100) / 100 : row.lat,
    lng: approximate ? Math.round(row.lng! * 100) / 100 : row.lng,
    price: Number(row.price),
  };
}

async function approximateIds(ids: string[]) {
  if (!ids.length) return new Set<string>();
  const rows = await db.propertyLocation.findMany({ where: { site, propertyId: { in: ids }, display: "Approximate" }, select: { propertyId: true } });
  return new Set(rows.map((row) => row.propertyId));
}

async function polygonFallback(q: Record<string, string>, poly: Point[]) {
  const orderBy = q.sort === "Lowest" ? [{ price: "asc" as const }, { id: "asc" as const }] : q.sort === "Highest" ? [{ price: "desc" as const }, { id: "asc" as const }] : [{ created: "desc" as const }, { id: "asc" as const }];
  const candidates = await db.property.findMany({ where: mapWhere(q), select: card, orderBy });
  const hidden = await hiddenIds(candidates.map((row) => row.id));
  const approximate = await approximateIds(candidates.map((row) => row.id));
  const matched = candidates.filter((row) => !hidden.has(row.id) && inside({ lat: row.lat!, lng: row.lng! }, poly));
  const page = Math.min(9999, Math.max(1, Number.parseInt(q.page || "1", 10) || 1));
  const size = 24;
  const clustered = matched.length > 250;
  const markers = clustered ? gridClusters(matched, approximate, Number(q.zoom) || 10, (poly.reduce((sum, point) => sum + point.lat, 0) / poly.length)) : matched.map((row) => priceMarker(row, approximate.has(row.id)));
  return {
    total: matched.length,
    truncated: false,
    serverClusters: clustered,
    markers,
    page,
    pages: Math.max(1, Math.ceil(matched.length / size)),
    rows: matched.slice((page - 1) * size, page * size).map((row) => publicCard(row, approximate.has(row.id))),
  };
}

export function gridClusters(rows: MapClusterInput[], approximate: Set<string>, requestedZoom: number, latitude: number): MapDbMarker[] {
  const zoom = Math.max(2, Math.min(20, requestedZoom));
  const latitudeStep = Math.max(0.002, 9_390_000 / 2 ** zoom / 111_320);
  const longitudeStep = latitudeStep / Math.max(0.2, Math.cos((latitude * Math.PI) / 180));
  const cells = new Map<string, MapClusterInput[]>();
  for (const row of rows) {
    const y = Math.floor((row.lat! + 90) / latitudeStep);
    const x = Math.floor((row.lng! + 180) / longitudeStep);
    const key = `${y}:${x}`;
    const cell = cells.get(key) || [];
    cell.push(row);
    cells.set(key, cell);
  }
  const markers: MapDbMarker[] = [];
  for (const [key, cell] of cells) {
    const first = cell[0];
    const isApproximate = cell.some((row) => approximate.has(row.id));
    const lat = cell.reduce((sum, row) => sum + row.lat!, 0) / cell.length;
    const lng = cell.reduce((sum, row) => sum + row.lng!, 0) / cell.length;
    markers.push({
      id: cell.length === 1 ? first.id : `grid-${key.replace(":", "-")}`,
      slug: cell.length === 1 ? first.slug : null,
      lat: isApproximate ? Math.round(lat * 100) / 100 : lat,
      lng: isApproximate ? Math.round(lng * 100) / 100 : lng,
      price: cell.length === 1 ? Number(first.price) : null,
      purpose: cell.length === 1 ? first.purpose : null,
      status: cell.length === 1 ? first.status : null,
      count: cell.length,
      approximate: isApproximate,
    });
  }
  return markers;
}

async function rawMapSearch(q: Record<string, string>) {
  const { postgis, geom } = await spatialCapabilities();
  const { conditions, poly, bounds } = queryConditions(q, postgis, geom);
  if (poly && !postgis) return polygonFallback(q, poly);

  const whereSql = Prisma.join(conditions, " AND ");
  const [{ total = 0 } = { total: 0 }] = await db.$queryRaw<{ total: number }[]>`
    SELECT COUNT(*)::int AS total FROM "Property" p WHERE ${whereSql}
  `;
  const page = Math.min(9999, Math.max(1, Number.parseInt(q.page || "1", 10) || 1));
  const size = 24;
  const offset = (page - 1) * size;
  const order = orderSql(q.sort);
  const pageIds = total
    ? await db.$queryRaw<{ id: string }[]>`
        SELECT p."id" FROM "Property" p WHERE ${whereSql}
        ORDER BY ${order} OFFSET ${offset} LIMIT ${size}
      `
    : [];
  const ids = pageIds.map((row) => row.id);
  const cardRows = ids.length ? await db.property.findMany({ where: { id: { in: ids } }, select: card }) : [];
  const cardsById = new Map(cardRows.map((row) => [row.id, row]));
  const rows = ids.map((id) => cardsById.get(id)).filter((row): row is Card => !!row);
  const approximate = await approximateIds(rows.map((row) => row.id));
  const pages = Math.max(1, Math.ceil(total / size));

  const clusterThreshold = 250;
  let markers: MapDbMarker[];
  let serverClusters = total > clusterThreshold;
  if (!serverClusters) {
    const pointRows = total
      ? await db.$queryRaw<MapDbMarker[]>`
          SELECT p."id"::text AS id, p."slug", p."lat", p."lng", p."price"::float8 AS price,
            p."purpose", p."status", 1::int AS count, COALESCE(location."display", 'Exact') = 'Approximate' AS approximate
          FROM "Property" p
          LEFT JOIN "PropertyLocation" location ON location."site" = p."site" AND location."propertyId" = p."id"
          WHERE ${whereSql}
          ORDER BY ${order}
        `
      : [];
    markers = pointRows.map((marker) => ({
      ...marker,
      lat: marker.approximate ? Math.round(marker.lat * 100) / 100 : marker.lat,
      lng: marker.approximate ? Math.round(marker.lng * 100) / 100 : marker.lng,
    }));
  } else if (postgis) {
    const zoom = Math.max(2, Math.min(20, Number(q.zoom) || 10));
    const clusterMeters = Math.max(35, 9_390_000 / 2 ** zoom);
    const point = geom
      ? Prisma.sql`p."geom"::geometry`
      : Prisma.sql`ST_SetSRID(ST_MakePoint(p."lng", p."lat"), 4326)`;
    markers = await db.$queryRaw<MapDbMarker[]>`
      WITH grouped AS (
        SELECT
          p."id", p."slug", p."lat", p."lng", p."price", p."purpose", p."status",
          COALESCE(location."display", 'Exact') = 'Approximate' AS approximate,
          ST_ClusterDBSCAN(ST_Transform(${point}, 3857), eps := ${clusterMeters}, minpoints := 2)
            OVER (ORDER BY p."id") AS cluster_id
        FROM "Property" p
        LEFT JOIN "PropertyLocation" location ON location."site" = p."site" AND location."propertyId" = p."id"
        WHERE ${whereSql}
      ), aggregate AS (
        SELECT cluster_id, CASE WHEN cluster_id IS NULL THEN "id" ELSE NULL END AS single_id,
          COUNT(*)::int AS count, AVG("lat")::float8 AS lat, AVG("lng")::float8 AS lng,
          (ARRAY_AGG("id"))[1]::text AS any_id, (ARRAY_AGG("slug"))[1] AS any_slug,
          (ARRAY_AGG("price"))[1]::float8 AS any_price, (ARRAY_AGG("purpose"))[1] AS any_purpose,
          (ARRAY_AGG("status"))[1] AS any_status, BOOL_OR(approximate) AS approximate
        FROM grouped
        GROUP BY cluster_id, CASE WHEN cluster_id IS NULL THEN "id" ELSE NULL END
      )
      SELECT CASE WHEN count = 1 THEN any_id ELSE 'cluster-' || cluster_id::text END AS id,
        CASE WHEN count = 1 THEN any_slug ELSE NULL END AS slug, lat, lng,
        CASE WHEN count = 1 THEN any_price ELSE NULL END AS price,
        CASE WHEN count = 1 THEN any_purpose ELSE NULL END AS purpose,
        CASE WHEN count = 1 THEN any_status ELSE NULL END AS status,
        count, approximate
      FROM aggregate
    `;
    markers = markers.map((marker) => ({
      ...marker,
      lat: marker.approximate ? Math.round(marker.lat * 100) / 100 : marker.lat,
      lng: marker.approximate ? Math.round(marker.lng * 100) / 100 : marker.lng,
    }));
  } else {
    const zoom = Math.max(2, Math.min(20, Number(q.zoom) || 10));
    const latitude = bounds ? (bounds.north + bounds.south) / 2 : 43.7;
    const latitudeStep = Math.max(0.002, 9_390_000 / 2 ** zoom / 111_320);
    const longitudeStep = latitudeStep / Math.max(0.2, Math.cos((latitude * Math.PI) / 180));
    markers = await db.$queryRaw<MapDbMarker[]>`
      WITH grouped AS (
        SELECT p."id", p."slug", p."lat", p."lng", p."price", p."purpose", p."status",
          COALESCE(location."display", 'Exact') = 'Approximate' AS approximate,
          FLOOR((p."lat" + 90) / ${latitudeStep}) AS y_cell,
          FLOOR((p."lng" + 180) / ${longitudeStep}) AS x_cell
        FROM "Property" p
        LEFT JOIN "PropertyLocation" location ON location."site" = p."site" AND location."propertyId" = p."id"
        WHERE ${whereSql}
      ), aggregate AS (
        SELECT y_cell, x_cell, COUNT(*)::int AS count, AVG("lat")::float8 AS lat, AVG("lng")::float8 AS lng,
          (ARRAY_AGG("id"))[1]::text AS any_id, (ARRAY_AGG("slug"))[1] AS any_slug,
          (ARRAY_AGG("price"))[1]::float8 AS any_price, (ARRAY_AGG("purpose"))[1] AS any_purpose,
          (ARRAY_AGG("status"))[1] AS any_status, BOOL_OR(approximate) AS approximate
        FROM grouped GROUP BY y_cell, x_cell
      )
      SELECT CASE WHEN count = 1 THEN any_id ELSE 'grid-' || y_cell::text || '-' || x_cell::text END AS id,
        CASE WHEN count = 1 THEN any_slug ELSE NULL END AS slug, lat, lng,
        CASE WHEN count = 1 THEN any_price ELSE NULL END AS price,
        CASE WHEN count = 1 THEN any_purpose ELSE NULL END AS purpose,
        CASE WHEN count = 1 THEN any_status ELSE NULL END AS status,
        count, approximate
      FROM aggregate
    `;
    markers = markers.map((marker) => ({
      ...marker,
      lat: marker.approximate ? Math.round(marker.lat * 100) / 100 : marker.lat,
      lng: marker.approximate ? Math.round(marker.lng * 100) / 100 : marker.lng,
    }));
  }

  return {
    total,
    truncated: false,
    serverClusters,
    markers,
    page,
    pages,
    rows: rows.map((row) => publicCard(row, approximate.has(row.id))),
  };
}

export async function mapSearch(q: Record<string, string>) {
  const { selected, ...baseQuery } = q;
  const stable = Object.fromEntries(Object.entries(baseQuery).filter(([, value]) => value).sort(([a], [b]) => a.localeCompare(b)));
  const cacheKey = "map:v2:" + createHash("sha256").update(JSON.stringify({ site, q: stable })).digest("hex");
  const cached = await mapCacheGet<Awaited<ReturnType<typeof rawMapSearch>>>(cacheKey);
  const result = cached || await rawMapSearch(baseQuery);
  if (!cached) await mapCacheSet(cacheKey, result);
  if (!selected) return { ...result, selected: null };
  const candidate = await db.property.findFirst({ where: { ...mapWhere(baseQuery), id: selected }, select: card });
  if (!candidate || (parsePolygon(baseQuery.polygon) && !inside({ lat: candidate.lat!, lng: candidate.lng! }, parsePolygon(baseQuery.polygon)!))) return { ...result, selected: null };
  const hidden = await hiddenIds([candidate.id]);
  if (hidden.has(candidate.id)) return { ...result, selected: null };
  const approximate = (await approximateIds([candidate.id])).has(candidate.id);
  return { ...result, selected: { ...publicCard(candidate, approximate), marker: priceMarker(candidate, approximate) } };
}

export async function nearby(center: Point, km: number, exclude?: string, take = 12) {
  const b = radiusBounds(center, km);
  const rows = await db.property.findMany({
    where: {
      ...mapWhere({}),
      ...(exclude ? { id: { not: exclude } } : {}),
      lat: { gte: b.south, lte: b.north },
      lng: { gte: b.west, lte: b.east },
    },
    select: card,
    take: 500,
  });
  const hidden = await hiddenIds(rows.map((r) => r.id));
  return rows
    .filter((r) => !hidden.has(r.id))
    .map((r) => ({ ...r, price: Number(r.price), distanceKm: distanceKm(center, { lat: r.lat!, lng: r.lng! }) }))
    .filter((r) => r.distanceKm <= km)
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, take);
}

/** Google Places (New) nearby search, server-side. Returns [] if not configured. */
export async function amenities(center: Point, category: string, radiusMeters = 2000) {
  const key = process.env.GOOGLE_MAPS_SERVER_KEY;
  const types = amenityTypes[category];
  if (!key || !types) return { configured: !!key, places: [] as { name: string; lat: number; lng: number; address: string; distanceKm: number }[] };
  const r = await fetch("https://places.googleapis.com/v1/places:searchNearby", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": key,
      "X-Goog-FieldMask": "places.displayName,places.location,places.shortFormattedAddress",
    },
    body: JSON.stringify({
      includedTypes: types,
      maxResultCount: 10,
      locationRestriction: { circle: { center: { latitude: center.lat, longitude: center.lng }, radius: Math.min(5000, radiusMeters) } },
    }),
    signal: AbortSignal.timeout(10000),
  });
  if (!r.ok) throw Error("Places request failed");
  const body = await r.json();
  return {
    configured: true,
    places: (body.places || []).map((p: any) => {
      const lat = p.location.latitude, lng = p.location.longitude;
      return { name: p.displayName?.text || "", lat, lng, address: p.shortFormattedAddress || "", distanceKm: distanceKm(center, { lat, lng }) };
    }),
  };
}
