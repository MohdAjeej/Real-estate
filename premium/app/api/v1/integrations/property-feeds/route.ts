import { route, json } from "@/lib/http";
import { db, site } from "@/lib/db";
import { ensureSources, configuration, registry, csvColumns } from "@/lib/feeds";
/** GET /api/v1/integrations/property-feeds — source registry, configuration state and inventory counts. */
export const GET = route("admin", async () => {
  const sources = await ensureSources();
  const since = new Date(Date.now() - 30 * 86400000);
  const [bySource, total, active, rentals, failed, recent, demo] = await Promise.all([
    db.property.groupBy({ by: ["sourceKey"], where: { site, deleted: null }, _count: true }),
    db.property.count({ where: { site, deleted: null, demo: false } }),
    db.property.count({ where: { site, deleted: null, demo: false, status: "Active" } }),
    db.property.count({ where: { site, deleted: null, demo: false, status: "Active", purpose: "Rent" } }),
    db.propertySyncLog.aggregate({ where: { site, created: { gte: since } }, _sum: { failed: true } }),
    db.property.findMany({ where: { site, deleted: null, demo: false }, orderBy: { updated: "desc" }, take: 10, select: { id: true, title: true, city: true, price: true, status: true, updated: true, sourceKey: true } }),
    db.property.count({ where: { site, deleted: null, demo: true } }),
  ]);
  const listings = await db.property.findMany({ where: { site, deleted: null, demo: false }, orderBy: { updated: "desc" }, take: 300, select: { id: true, title: true, city: true, lat: true, lng: true } });
  const displays = await db.propertyLocation.findMany({ where: { site, propertyId: { in: listings.map((l) => l.id) } }, select: { propertyId: true, display: true } });
  return json({
    sources: sources.map((s) => {
      const r = registry.find((x) => x.key === s.key);
      const c = r ? configuration(r.key) : null;
      return { ...s, configuration: c ? { configured: c.configured, approved: c.approved, missing: c.missing, approvalFlag: c.approvalFlag, ready: c.ready } : null, listings: bySource.find((b) => b.sourceKey === s.key)?._count || 0 };
    }),
    totals: { listings: total, active, rentals, failedImports30d: failed._sum.failed || 0, demonstration: demo, manual: bySource.find((b) => b.sourceKey === null)?._count || 0 },
    recent: recent.map((r) => ({ ...r, price: Number(r.price) })),
    csvColumns,
    locations: listings.map((l) => ({ id: l.id, title: l.title, city: l.city, mapped: l.lat != null && l.lng != null, display: displays.find((d) => d.propertyId === l.id)?.display || "Exact" })),
  });
});
