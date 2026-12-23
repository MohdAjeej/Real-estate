import { route, json } from "@/lib/http";
import { db, site } from "@/lib/db";
import { ensureSources } from "@/lib/feeds";
import { mapsKey } from "@/lib/health-keys";
/** GET /api/v1/integrations/health — status of every external dependency, from stored results only. */
export const GET = route("admin", async () => {
  const [sources, rates, lastRateHistory, brochures, tours, checklist] = await Promise.all([
    ensureSources(),
    db.mortgageRate.findMany({ orderBy: { fetchedAt: "desc" } }),
    db.mortgageRateHistory.count(),
    db.brochure.count({ where: { site, published: true } }),
    db.propertyVirtualTour.count({ where: { site, published: true, authorized: true } }),
    db.complianceRequirement.groupBy({ by: ["status"], where: { site }, _count: true }),
  ]);
  const newest = rates[0]?.fetchedAt;
  const ageHours = newest ? (Date.now() - newest.getTime()) / 3600000 : null;
  const checks = [
    ...sources.map((s) => ({
      name: s.name,
      group: "Listing data",
      status: s.status === "Connected" ? (s.lastError ? "Warning" : "OK") : s.status === "Error" ? "Error" : s.status === "Available" ? "OK" : "Not configured",
      detail: s.status + (s.lastSuccessAt ? " · last success " + s.lastSuccessAt.toISOString() : "") + (s.lastError ? " · " + s.lastError : ""),
    })),
    { name: "Bank of Canada Valet", group: "Rates", status: ageHours == null ? "Not configured" : ageHours > 24 * 9 ? "Warning" : "OK", detail: newest ? `${rates.length} series · fetched ${newest.toISOString()} · ${lastRateHistory} history rows` : "Not yet synced" },
    { name: "Google Maps (browser key)", group: "Maps", status: mapsKey.browser ? "OK" : "Not configured", detail: mapsKey.browser ? "NEXT_PUBLIC_MAPS_KEY set" + (mapsKey.mapId ? " · map ID set" : " · no map ID (boundary shading off)") : "Set NEXT_PUBLIC_MAPS_KEY" },
    { name: "Google Geocoding / Places (server key)", group: "Maps", status: mapsKey.server ? "OK" : "Not configured", detail: mapsKey.server ? "GOOGLE_MAPS_SERVER_KEY set" : "Feed listings without coordinates will not be geocoded" },
    { name: "Media storage", group: "Media", status: "OK", detail: process.env.S3_BUCKET ? "S3 bucket" : "Local disk (" + (process.env.MEDIA_DIR || "./storage") + ")" },
    { name: "Published brochures", group: "Content", status: brochures ? "OK" : "Warning", detail: brochures + " published" },
    { name: "Published virtual tours", group: "Content", status: "OK", detail: tours + " published" },
    { name: "RECO checklist", group: "Compliance", status: checklist.some((c) => c.status === "Action Required") ? "Warning" : "OK", detail: checklist.map((c) => c.status + ": " + c._count).join(" · ") },
  ];
  return json({ checks, checkedAt: new Date().toISOString() });
});
