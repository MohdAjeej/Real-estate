import { db, site } from "./db";
import { slug, types } from "./data";
import { listing } from "./rules";
import { geocode } from "./geo";
import { randomUUID } from "node:crypto";
import { z } from "zod";

/**
 * Authorized listing integrations.
 *
 * Every source is inactive until its credentials AND an explicit approval flag
 * (set only after the brokerage agreement is signed) are present. The registry
 * never reports a source as connected unless a sync has succeeded.
 *
 * Provider facts verified 2026-12-23:
 * - CREA DDF® Web API (ddfapi-docs.realtor.ca): OAuth 2.0 client credentials at
 *   https://identity.crea.ca/connect/token, scope DDFApi_Read, 60-minute token.
 *   OData at https://ddfapi.realtor.ca/odata/v1/. $top ≤ 100, @odata.nextLink
 *   paging. Property/PropertyReplication filtered by ModificationTimestamp for
 *   incremental sync; the unfiltered replication master list (ListingKey +
 *   ModificationTimestamp) must be used to delete records no longer distributed.
 * - PropTx / Amplify Syndication (developer.ampre.ca): RESO Web API at
 *   https://query.ampre.ca/odata/, bearer token issued after vendor and broker
 *   agreements. Replication orders by ModificationTimestamp,ListingKey with a
 *   keyset filter. Rate limit 60,000 requests/min per vendor; 429 responses carry
 *   X-Rate-Limit-Retry-After-Seconds. Photo changes do not update
 *   ModificationTimestamp (MediaChangeTimestamp does).
 */

export type Normalized = {
  sourceListingKey: string;
  mls: string | null;
  title: string;
  address: string;
  city: string;
  area: string;
  postal: string;
  type: (typeof types)[number];
  purpose: "Buy" | "Rent" | "Pre-construction";
  status: "Active" | "Pending" | "Sold" | "Leased" | "Draft";
  price: number;
  beds: number;
  baths: number;
  size: number;
  parking: number;
  photos: string[];
  description: string;
  lat: number | null;
  lng: number | null;
  openAt: Date | null;
  sourceUpdated: Date | null;
  attribution: string;
  listingBrokerage: string | null;
  listingAgent: string | null;
  virtualTourUrl: string | null;
  amenities: string[];
  detail: Record<string, string>;
};

export const registry = [
  {
    key: "crea-ddf",
    name: "REALTOR.ca DDF® Web API",
    kind: "MLS® feed (RESO Web API)",
    provider: "Canadian Real Estate Association (CREA)",
    website: "https://www.realtor.ca/ddf",
    docsUrl: "https://ddfapi-docs.realtor.ca/",
    attribution:
      "The listing data is provided under copyright by the Canadian Real Estate Association. The trademarks REALTOR®, REALTORS® and the REALTOR® logo are controlled by CREA and identify real estate professionals who are members of CREA. MLS®, Multiple Listing Service® and the associated logos are owned by CREA.",
    env: ["DDF_CLIENT_ID", "DDF_CLIENT_SECRET"],
    approval: "DDF_APPROVED",
  },
  {
    key: "proptx-idx",
    name: "PropTx IDX (Amplify RESO Web API)",
    kind: "MLS® IDX feed (RESO Web API)",
    provider: "PropTx Innovations Inc.",
    website: "https://webapp.proptx.ca/oas/common/IDX_Data_Feed.jsp",
    docsUrl: "https://developer.ampre.ca/docs/getting-started",
    attribution:
      "Listing information provided by PropTx Innovations Inc. under licence. Display is subject to the IDX agreement; confirm the required notice wording with PropTx before publication.",
    env: ["PROPTX_IDX_TOKEN"],
    approval: "PROPTX_IDX_APPROVED",
  },
  {
    key: "proptx-vow",
    name: "PropTx VOW (registered users only)",
    kind: "MLS® VOW feed",
    provider: "PropTx Innovations Inc.",
    website: "https://webapp.proptx.ca/oas/common/IDX_Data_Feed.jsp",
    docsUrl: "https://developer.ampre.ca/docs/getting-started",
    attribution: "VOW data may only be shown to registered, signed-in clients under the VOW agreement.",
    env: ["PROPTX_VOW_TOKEN"],
    approval: "PROPTX_VOW_APPROVED",
  },
  {
    key: "brokerage-json",
    name: "Brokerage JSON feed",
    kind: "Brokerage-owned listings (HTTPS JSON)",
    provider: "Brokerage",
    website: null,
    docsUrl: null,
    attribution: "Listing supplied by the brokerage.",
    env: ["LISTING_FEED"],
    approval: "FEED_APPROVED",
  },
  {
    key: "csv",
    name: "Authorized CSV / Excel import",
    kind: "Manual import",
    provider: "Brokerage",
    website: null,
    docsUrl: null,
    attribution: "Listing entered by the brokerage from authorized records.",
    env: [],
    approval: null,
  },
  {
    key: "manual",
    name: "Manual listing entry",
    kind: "Manual entry",
    provider: "Brokerage",
    website: null,
    docsUrl: null,
    attribution: "Listing entered by the brokerage.",
    env: [],
    approval: null,
  },
] as const;
export type SourceKey = (typeof registry)[number]["key"];

export function configuration(key: SourceKey) {
  const r = registry.find((x) => x.key === key)!;
  const missing = r.env.filter((v) => !process.env[v]);
  const approved = !r.approval || process.env[r.approval] === "yes";
  return {
    configured: missing.length === 0,
    approved,
    missing,
    approvalFlag: r.approval,
    // Credentials are never returned; only whether they are present.
    ready: missing.length === 0 && approved && r.env.length > 0,
  };
}

/** Create registry rows without touching admin-edited fields. */
export async function ensureSources() {
  for (const r of registry) {
    const c = configuration(r.key);
    const existing = await db.propertyDataSource.findUnique({ where: { site_key: { site, key: r.key } } });
    const status = !r.env.length
      ? "Available"
      : !c.configured
        ? "Not configured"
        : !c.approved
          ? "Pending approval"
          : existing?.lastSuccessAt && (!existing.lastSyncAt || existing.lastSuccessAt >= existing.lastSyncAt)
            ? "Connected"
            : existing?.lastError
              ? "Error"
              : "Ready to sync";
    await db.propertyDataSource.upsert({
      where: { site_key: { site, key: r.key } },
      create: {
        site,
        key: r.key,
        name: r.name,
        kind: r.kind,
        provider: r.provider,
        website: r.website,
        docsUrl: r.docsUrl,
        attribution: r.attribution,
        status,
        authorized: c.ready,
      },
      update: { name: r.name, kind: r.kind, provider: r.provider, website: r.website, docsUrl: r.docsUrl, status, authorized: c.ready || !r.env.length },
    });
  }
  return db.propertyDataSource.findMany({ where: { site }, orderBy: { created: "asc" } });
}

// ───────────── HTTP with retries ─────────────

export async function fetchRetry(url: string, init: RequestInit = {}, attempts = 3, f: typeof fetch = fetch) {
  let last: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      const r = await f(url, { ...init, redirect: "error", signal: AbortSignal.timeout(30000) });
      if (r.status === 429 || r.status >= 500) {
        const wait = Number(r.headers.get("X-Rate-Limit-Retry-After-Seconds") || r.headers.get("Retry-After") || 0);
        last = Error("HTTP " + r.status);
        await new Promise((res) => setTimeout(res, Math.min(60, wait || 2 ** i) * 1000));
        continue;
      }
      if (!r.ok) throw Error("HTTP " + r.status);
      return r;
    } catch (e) {
      last = e;
      if (i < attempts - 1) await new Promise((res) => setTimeout(res, 2 ** i * 1000));
    }
  }
  throw last;
}

// ───────────── RESO normalization (DDF and PropTx share the RESO dictionary) ─────────────

const subtype: [RegExp, (typeof types)[number]][] = [
  [/semi/i, "Semi-detached"],
  [/town|row/i, "Townhouse"],
  [/condo|apartment|strata/i, "Condo"],
  [/bungalow/i, "Bungalow"],
  [/vacant|land|lot/i, "Land"],
  [/commercial|retail|office|industrial|business/i, "Commercial"],
  [/detached|single|house|residential/i, "Detached"],
];
const str = (v: unknown) => (v == null ? "" : String(v)).trim();
const num = (v: unknown) => (v == null || v === "" ? NaN : Number(v));

export function normalizeReso(raw: Record<string, any>, source: SourceKey): Normalized {
  const key = str(raw.ListingKey);
  if (!key) throw Error("Missing ListingKey");
  const lease = num(raw.LeaseAmount) || num(raw.TotalActualRent);
  const list = num(raw.ListPrice);
  const rent = !(list > 0) && lease > 0;
  const price = rent ? lease : list;
  if (!(price > 0)) throw Error("Missing price");
  const typeText = [raw.PropertySubType, ...(Array.isArray(raw.StructureType) ? raw.StructureType : [raw.StructureType]), raw.PropertyType].map(str).join(" ");
  const type = subtype.find(([re]) => re.test(typeText))?.[1] || "Detached";
  const s = str(raw.StandardStatus || raw.MlsStatus).toLowerCase();
  const status = /closed|sold/.test(s) ? (rent ? "Leased" : "Sold") : /pending|contract/.test(s) ? "Pending" : /active|new|coming/.test(s) || !s ? "Active" : "Draft";
  const media = (Array.isArray(raw.Media) ? raw.Media : [])
    .filter((m: any) => str(m.MediaStatus) !== "Deleted" && /^https:\/\//.test(str(m.MediaURL)) && !/video/i.test(str(m.MediaCategory)))
    .sort((a: any, b: any) => num(a.Order) - num(b.Order))
    .map((m: any) => str(m.MediaURL))
    .slice(0, 25);
  const lat = num(raw.Latitude), lng = num(raw.Longitude);
  const address = str(raw.UnparsedAddress) || [raw.StreetNumber, raw.StreetName, raw.StreetSuffix].map(str).filter(Boolean).join(" ");
  const city = str(raw.City);
  const size = num(raw.LivingArea) || num(raw.AboveGradeFinishedArea) || num(raw.BuildingAreaTotal);
  const office = str(raw.ListOfficeName || raw.ListOfficeKey);
  const tour = str(raw.VirtualTourURLUnbranded || raw.VirtualTourURLBranded);
  const open = Array.isArray(raw.OpenHouse) ? raw.OpenHouse : [];
  const nextOpen = open
    .map((o: any) => new Date(str(o.OpenHouseStartTime).includes("T") ? o.OpenHouseStartTime : str(o.OpenHouseDate) + "T" + (str(o.OpenHouseStartTime) || "00:00")))
    .filter((d: Date) => !isNaN(+d) && +d > Date.now())
    .sort((a: Date, b: Date) => +a - +b)[0];
  const reg = registry.find((r) => r.key === source)!;
  return {
    sourceListingKey: key,
    mls: str(raw.ListingId) || null,
    title: [type, "in", str(raw.SubdivisionName || raw.CityRegion) || city].join(" ").slice(0, 180),
    address: address.slice(0, 180),
    city: city.slice(0, 180),
    area: str(raw.SubdivisionName || raw.CityRegion).slice(0, 100),
    postal: str(raw.PostalCode).toUpperCase().slice(0, 12),
    type,
    purpose: rent ? "Rent" : "Buy",
    status,
    price,
    beds: Math.max(0, Math.round(num(raw.BedroomsTotal) || 0)),
    baths: Math.max(0, (num(raw.BathroomsTotalInteger) || 0) + 0.5 * (num(raw.BathroomsPartial) || 0)),
    size: Number.isFinite(size) && size > 0 ? Math.round(size) : 0,
    parking: Math.max(0, Math.round(num(raw.ParkingTotal) || 0)),
    photos: media,
    description: str(raw.PublicRemarks).slice(0, 6000),
    lat: Number.isFinite(lat) && lat !== 0 ? lat : null,
    lng: Number.isFinite(lng) && lng !== 0 ? lng : null,
    openAt: nextOpen || null,
    sourceUpdated: raw.ModificationTimestamp ? new Date(raw.ModificationTimestamp) : null,
    attribution: reg.attribution,
    listingBrokerage: office || null,
    listingAgent: str(raw.ListAgentFullName) || null,
    virtualTourUrl: /^https:\/\//.test(tour) ? tour : null,
    amenities: [],
    detail: Object.fromEntries(
      [
        ["Listing brokerage", office],
        ["More information", str(raw.ListingURL)],
        ["Taxes", str(raw.TaxAnnualAmount)],
        ["Monthly fees", str(raw.AssociationFee)],
      ].filter(([, v]) => v),
    ),
  };
}

/** The brokerage JSON feed uses this app's own listing schema. */
export function normalizeBrokerage(raw: unknown): Normalized {
  const { authorized, ...x } = listing.parse(raw);
  void authorized;
  return {
    ...x,
    sourceListingKey: x.reference,
    mls: x.mls ?? null,
    lat: null,
    lng: null,
    openAt: x.openAt ? new Date(x.openAt) : null,
    sourceUpdated: null,
    attribution: registry.find((r) => r.key === "brokerage-json")!.attribution,
    listingBrokerage: null,
    listingAgent: null,
    virtualTourUrl: x.detail.Tour?.startsWith("https://") ? x.detail.Tour : null,
  };
}

// ───────────── Provider clients ─────────────

let ddfToken: { value: string; expires: number } | null = null;
async function ddfAuth(f: typeof fetch) {
  if (ddfToken && ddfToken.expires > Date.now() + 60000) return ddfToken.value;
  const r = await fetchRetry(
    "https://identity.crea.ca/connect/token",
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "client_credentials",
        client_id: process.env.DDF_CLIENT_ID!,
        client_secret: process.env.DDF_CLIENT_SECRET!,
        scope: "DDFApi_Read",
      }),
    },
    3,
    f,
  );
  const body = z.object({ access_token: z.string(), expires_in: z.number() }).parse(await r.json());
  ddfToken = { value: body.access_token, expires: Date.now() + body.expires_in * 1000 };
  return ddfToken.value;
}

async function* odataPages(first: string, headers: () => Promise<Record<string, string>>, f: typeof fetch, maxPages = 500) {
  let url: string | undefined = first;
  for (let i = 0; url && i < maxPages; i++) {
    if (!url.startsWith("https://")) throw Error("Refusing non-HTTPS next link");
    const r = await fetchRetry(url, { headers: { Accept: "application/json", ...(await headers()) } }, 3, f);
    const body = (await r.json()) as { value?: Record<string, any>[]; "@odata.nextLink"?: string };
    yield body.value || [];
    url = body["@odata.nextLink"];
  }
}

type Batch = { rows: unknown[]; activeKeys?: Set<string>; cursor?: string };

async function pullDdf(cursor: string | null, f: typeof fetch): Promise<Batch> {
  const base = "https://ddfapi.realtor.ca/odata/v1/";
  const auth = async () => ({ Authorization: "Bearer " + (await ddfAuth(f)) });
  // Master list: every listing currently approved for this destination.
  const activeKeys = new Set<string>();
  const changed: string[] = [];
  let newest = cursor || "";
  for await (const page of odataPages(base + "Property/PropertyReplication()?$top=100", auth, f, 5000))
    for (const x of page) {
      const k = str(x.ListingKey);
      if (!k) continue;
      activeKeys.add(k);
      const ts = str(x.ModificationTimestamp);
      if (!cursor || ts > cursor) changed.push(k);
      if (ts > newest) newest = ts;
    }
  const rows: unknown[] = [];
  for (const k of changed.slice(0, 2000)) {
    const r = await fetchRetry(base + "Property('" + encodeURIComponent(k) + "')", { headers: { Accept: "application/json", ...(await auth()) } }, 3, f);
    rows.push(await r.json());
  }
  return { rows, activeKeys, cursor: changed.length > 2000 ? cursor || undefined : newest || undefined };
}

async function pullProptx(token: string, cursor: string | null, f: typeof fetch): Promise<Batch> {
  const base = "https://query.ampre.ca/odata/Property";
  const auth = async () => ({ Authorization: "Bearer " + token });
  const [ts, key] = (cursor || "").split("|");
  const filter = ts
    ? `ModificationTimestamp gt ${ts} or (ModificationTimestamp eq ${ts} and ListingKey gt '${(key || "").replace(/'/g, "''")}')`
    : "";
  const rows: Record<string, any>[] = [];
  const url =
    base + "?$orderby=ModificationTimestamp,ListingKey&$top=1000" + (filter ? "&$filter=" + encodeURIComponent(filter) : "");
  // Keyset replication per Amplify docs: re-query from the last (timestamp, key).
  let next: string | null = url;
  for (let i = 0; next && i < 20; i++) {
    let last: Record<string, any> | undefined;
    for await (const page of odataPages(next, auth, f, 1)) {
      rows.push(...page);
      last = page[page.length - 1];
      next = page.length === 1000 && last
        ? base + "?$orderby=ModificationTimestamp,ListingKey&$top=1000&$filter=" +
          encodeURIComponent(`ModificationTimestamp gt ${last.ModificationTimestamp} or (ModificationTimestamp eq ${last.ModificationTimestamp} and ListingKey gt '${str(last.ListingKey).replace(/'/g, "''")}')`)
        : null;
    }
  }
  const tail = rows[rows.length - 1];
  return { rows, cursor: tail ? `${tail.ModificationTimestamp}|${tail.ListingKey}` : cursor || undefined };
}

async function pullBrokerage(f: typeof fetch): Promise<Batch> {
  const r = await fetchRetry(
    process.env.LISTING_FEED!,
    { headers: process.env.FEED_TOKEN ? { Authorization: "Bearer " + process.env.FEED_TOKEN } : {} },
    3,
    f,
  );
  const rows = z.array(z.unknown()).max(500).parse(await r.json());
  return { rows };
}

// ───────────── Apply a batch ─────────────

export type Counts = {
  fetched: number;
  inserted: number;
  changed: number;
  priceChanges: number;
  statusChanges: number;
  removed: number;
  duplicates: number;
  failed: number;
  errors: { key: string; error: string }[];
};

export async function apply(sourceKey: SourceKey, rows: unknown[], opts: { activeKeys?: Set<string>; normalize: (x: unknown) => Normalized; geocodeMissing?: boolean }) {
  const counts: Counts = { fetched: rows.length, inserted: 0, changed: 0, priceChanges: 0, statusChanges: 0, removed: 0, duplicates: 0, failed: 0, errors: [] };
  const seen = new Set<string>();
  for (const raw of rows) {
    let n: Normalized;
    try {
      n = opts.normalize(raw);
    } catch (e: any) {
      counts.failed++;
      counts.errors.push({ key: str((raw as any)?.ListingKey || (raw as any)?.reference) || "?", error: String(e?.issues?.[0]?.message || e?.message || e).slice(0, 200) });
      continue;
    }
    if (seen.has(n.sourceListingKey)) {
      counts.duplicates++;
      continue;
    }
    seen.add(n.sourceListingKey);
    try {
      // Cross-source duplicate: the same MLS® number already supplied by another source.
      if (n.mls) {
        const other = await db.property.findFirst({
          where: { site, mls: n.mls, deleted: null, NOT: { sourceKey: sourceKey } },
          select: { id: true, sourceKey: true },
        });
        if (other && other.sourceKey) {
          counts.duplicates++;
          continue;
        }
      }
      if ((n.lat == null || n.lng == null) && opts.geocodeMissing && n.address && n.city) {
        const g = await geocode(`${n.address}, ${n.city}, ON ${n.postal}`);
        if (g && (g.accuracy === "Rooftop" || g.accuracy === "Interpolated")) {
          n.lat = g.lat;
          n.lng = g.lng;
        }
      }
      const reference = sourceKey + ":" + n.sourceListingKey;
      const old = await db.property.findFirst({
        where: { site, OR: [{ sourceKey, sourceListingKey: n.sourceListingKey }, { reference }] },
      });
      const { sourceListingKey, ...fields } = n;
      const data = {
        ...fields,
        reference: old?.reference || reference,
        sourceKey,
        sourceListingKey,
        luxury: n.purpose === "Buy" && n.price >= 2000000,
        featured: old?.featured ?? false,
        garage: old?.garage ?? false,
        basement: old?.basement ?? false,
        furnished: old?.furnished ?? false,
        deleted: null,
      };
      const record = await db.$transaction(async (tx) => {
        const x = old
          ? await tx.property.update({ where: { id: old.id }, data })
          : await tx.property.create({ data: { ...data, site, slug: slug(n.title + " " + n.city) + "-" + randomUUID().slice(0, 8) } });
        if (!old || Number(old.price) !== n.price) await tx.priceHistory.create({ data: { site, propertyId: x.id, price: n.price } });
        if (n.lat != null && n.lng != null)
          await tx.propertyCoordinates.upsert({
            where: { propertyId: x.id },
            create: { site, propertyId: x.id, lat: n.lat, lng: n.lng, accuracy: "Rooftop", source: "Feed" },
            update: { lat: n.lat, lng: n.lng, source: "Feed", geocodedAt: new Date() },
          });
        await tx.propertyMedia.deleteMany({ where: { site, propertyId: x.id, source: sourceKey } });
        await tx.propertyMedia.createMany({
          data: [
            ...n.photos.map((url, order) => ({ site, propertyId: x.id, kind: "Photo", url, order, source: sourceKey, authorized: true, published: true })),
            ...(n.virtualTourUrl ? [{ site, propertyId: x.id, kind: "Video", url: n.virtualTourUrl, title: "Virtual tour", source: sourceKey, authorized: true, published: true }] : []),
          ],
        });
        return x;
      });
      if (!old) counts.inserted++;
      else {
        counts.changed++;
        if (Number(old.price) !== n.price) counts.priceChanges++;
        if (old.status !== n.status) counts.statusChanges++;
      }
      void record;
    } catch (e: any) {
      counts.failed++;
      counts.errors.push({ key: n.sourceListingKey, error: String(e?.message || e).slice(0, 200) });
    }
  }
  // Remove listings no longer in the provider's master list (DDF requirement).
  // Feed-supplied content is purged; the row is kept (soft-deleted) so existing
  // enquiries that reference it stay intact.
  if (opts.activeKeys) {
    const stale = await db.property.findMany({
      where: { site, sourceKey, deleted: null, sourceListingKey: { notIn: [...opts.activeKeys] } },
      select: { id: true },
    });
    for (const s of stale) {
      await db.$transaction([
        db.property.update({ where: { id: s.id }, data: { deleted: new Date(), status: "Draft", photos: [], description: "", lat: null, lng: null } }),
        db.propertyMedia.deleteMany({ where: { site, propertyId: s.id, source: sourceKey } }),
        db.propertyCoordinates.deleteMany({ where: { propertyId: s.id } }),
      ]);
      counts.removed++;
    }
  }
  return counts;
}

// ───────────── Orchestration ─────────────

export async function syncSource(key: SourceKey, trigger = "Manual", f: typeof fetch = fetch) {
  await ensureSources();
  const source = await db.propertyDataSource.findUniqueOrThrow({ where: { site_key: { site, key } } });
  const c = configuration(key);
  if (!c.ready) {
    const log = await db.propertySyncLog.create({
      data: {
        site,
        sourceId: source.id,
        trigger,
        status: "Skipped",
        finished: new Date(),
        message: !c.configured ? "Credentials not configured: " + c.missing.join(", ") : "Awaiting brokerage approval (" + c.approvalFlag + "=yes)",
      },
    });
    return { ok: false, status: "Skipped", log };
  }
  const feed = await db.propertyFeed.upsert({
    where: { sourceId_name: { sourceId: source.id, name: "Property" } },
    create: { site, sourceId: source.id, name: "Property", enabled: true },
    update: {},
  });
  const log = await db.propertySyncLog.create({ data: { site, sourceId: source.id, feedId: feed.id, trigger, status: "Running" } });
  await db.propertyDataSource.update({ where: { id: source.id }, data: { lastSyncAt: new Date() } });
  try {
    let batch: Batch;
    let normalize: (x: unknown) => Normalized;
    if (key === "crea-ddf") {
      batch = await pullDdf(feed.cursor, f);
      normalize = (x) => normalizeReso(x as Record<string, any>, key);
    } else if (key === "proptx-idx" || key === "proptx-vow") {
      batch = await pullProptx(process.env[key === "proptx-idx" ? "PROPTX_IDX_TOKEN" : "PROPTX_VOW_TOKEN"]!, feed.cursor, f);
      normalize = (x) => normalizeReso(x as Record<string, any>, key);
    } else if (key === "brokerage-json") {
      batch = await pullBrokerage(f);
      normalize = normalizeBrokerage;
    } else throw Error("This source is updated through the admin import");
    const counts = await apply(key, batch.rows, { activeKeys: batch.activeKeys, normalize, geocodeMissing: true });
    const status = counts.failed ? (counts.failed === counts.fetched && counts.fetched ? "Failed" : "Partial") : "Success";
    const { errors, ...numbers } = counts;
    await db.$transaction([
      db.propertySyncLog.update({
        where: { id: log.id },
        data: { ...numbers, errors: errors.slice(0, 100), status, finished: new Date(), message: `${counts.inserted} new, ${counts.changed} updated, ${counts.removed} removed` },
      }),
      db.propertyFeed.update({ where: { id: feed.id }, data: { cursor: batch.cursor ?? feed.cursor, lastRunAt: new Date() } }),
      db.propertyDataSource.update({
        where: { id: source.id },
        data: status === "Failed" ? { lastError: errors[0]?.error || "Sync failed", status: "Error" } : { lastSuccessAt: new Date(), lastError: null, status: "Connected" },
      }),
      db.audit.create({ data: { site, actor: trigger === "Manual" ? "Admin" : "Feed", action: "Sync " + key, target: String(counts.fetched) } }),
    ]);
    return { ok: status !== "Failed", status, counts: numbers, errors: errors.slice(0, 20) };
  } catch (e: any) {
    const message = String(e?.message || e).slice(0, 300);
    await db.$transaction([
      db.propertySyncLog.update({ where: { id: log.id }, data: { status: "Failed", finished: new Date(), message, errors: [{ key: "-", error: message }] } }),
      db.propertyDataSource.update({ where: { id: source.id }, data: { lastError: message, status: "Error" } }),
    ]);
    return { ok: false, status: "Failed", error: message };
  }
}

export async function syncAll(trigger = "Scheduled") {
  const out: Record<string, unknown> = {};
  for (const r of registry) if (r.env.length && configuration(r.key).ready) out[r.key] = await syncSource(r.key, trigger);
  return out;
}

// ───────────── CSV / Excel import ─────────────

const csvRow = z.object({
  reference: z.string().trim().min(1).max(120),
  title: z.string().trim().min(1).max(180),
  address: z.string().trim().min(1).max(180),
  city: z.string().trim().min(1).max(180),
  area: z.string().max(100).default(""),
  postal: z.string().max(12).default(""),
  mls: z.string().max(40).optional(),
  type: z.enum(types),
  purpose: z.enum(["Buy", "Rent", "Pre-construction"]),
  status: z.enum(["Active", "Pending", "Sold", "Leased", "Draft"]),
  price: z.coerce.number().positive().max(1e9),
  beds: z.coerce.number().int().min(0).max(50),
  baths: z.coerce.number().min(0).max(50),
  size: z.coerce.number().int().min(0).max(1e6),
  parking: z.coerce.number().int().min(0).max(100).default(0),
  photos: z.string().max(10000),
  description: z.string().max(6000).default(""),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  virtual_tour: z.string().max(1600).optional(),
  listing_brokerage: z.string().max(180).optional(),
  authorized: z.enum(["true", "yes", "TRUE", "YES"], { message: "Each row needs authorized=true (publication rights confirmed)" }),
});
export const csvColumns = Object.keys(csvRow.shape);

export async function importCsv(text: string, actor: string) {
  const Papa = (await import("papaparse")).default;
  const parsed = Papa.parse<Record<string, string>>(text, { header: true, skipEmptyLines: true, transformHeader: (h) => h.trim().toLowerCase() });
  if (parsed.data.length > 500) throw Error("Import up to 500 rows at a time");
  await ensureSources();
  const source = await db.propertyDataSource.findUniqueOrThrow({ where: { site_key: { site, key: "csv" } } });
  const log = await db.propertySyncLog.create({ data: { site, sourceId: source.id, trigger: "CSV import by " + actor, status: "Running" } });
  const counts = await apply("csv", parsed.data, {
    normalize: (raw) => {
      const r = csvRow.parse(Object.fromEntries(Object.entries(raw as Record<string, string>).map(([k, v]) => [k, v === "" ? undefined : v])));
      const photos = r.photos.split(/[|\s]+/).filter(Boolean);
      if (!photos.length || !photos.every((p) => /^https:\/\/\S+$/.test(p))) throw Error("photos must be HTTPS URLs separated by |");
      return {
        sourceListingKey: r.reference,
        mls: r.mls || null,
        title: r.title,
        address: r.address,
        city: r.city,
        area: r.area,
        postal: r.postal,
        type: r.type,
        purpose: r.purpose,
        status: r.status,
        price: r.price,
        beds: r.beds,
        baths: r.baths,
        size: r.size,
        parking: r.parking,
        photos: photos.slice(0, 25),
        description: r.description,
        lat: r.lat ?? null,
        lng: r.lng ?? null,
        openAt: null,
        sourceUpdated: null,
        attribution: registry.find((x) => x.key === "csv")!.attribution,
        listingBrokerage: r.listing_brokerage || null,
        listingAgent: null,
        virtualTourUrl: r.virtual_tour?.startsWith("https://") ? r.virtual_tour : null,
        amenities: [],
        detail: {},
      };
    },
    geocodeMissing: true,
  });
  const { errors, ...numbers } = counts;
  const status = counts.failed ? (counts.failed === counts.fetched ? "Failed" : "Partial") : "Success";
  await db.propertySyncLog.update({ where: { id: log.id }, data: { ...numbers, errors: errors.slice(0, 100), status, finished: new Date(), message: `${counts.inserted} new, ${counts.changed} updated` } });
  if (status !== "Failed") await db.propertyDataSource.update({ where: { id: source.id }, data: { lastSyncAt: new Date(), lastSuccessAt: new Date(), lastError: null } });
  return { status, counts: numbers, errors: errors.slice(0, 50) };
}
