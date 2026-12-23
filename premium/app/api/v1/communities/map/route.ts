import { route, json } from "@/lib/http";
import { db, site } from "@/lib/db";
import { municipalities } from "@/lib/geo";
import { slug } from "@/lib/data";
/**
 * GET /api/v1/communities/map — GTA municipalities with their map centre and live counts.
 * Counts and averages use only non-demo active listings in this brokerage's database.
 */
export const GET = route("public", async () => {
  const stats = await db.property.groupBy({
    by: ["city", "purpose"],
    where: { site, deleted: null, demo: false, status: "Active" },
    _count: true,
    _avg: { price: true },
  });
  const mapped = await db.property.groupBy({
    by: ["city"],
    where: { site, deleted: null, demo: false, status: "Active", lat: { not: null } },
    _count: true,
  });
  return json({
    communities: Object.entries(municipalities).map(([name, c]) => {
      const sale = stats.find((s) => s.city === name && s.purpose === "Buy");
      const rent = stats.find((s) => s.city === name && s.purpose === "Rent");
      return {
        name,
        slug: slug(name),
        center: { lat: c.lat, lng: c.lng },
        zoom: c.zoom,
        forSale: sale?._count || 0,
        forRent: rent?._count || 0,
        averageAsking: sale?._avg.price ? Math.round(Number(sale._avg.price)) : null,
        mapped: mapped.find((m) => m.city === name)?._count || 0,
      };
    }),
    note: "Figures cover this brokerage's active, non-demonstration inventory only. Boundaries come from Google Maps data-driven styling when a map ID is configured.",
  }, 200, "public, max-age=300");
});
