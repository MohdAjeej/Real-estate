import { route, json } from "@/lib/http";
import { search } from "@/lib/search";
import { mapSearch } from "@/lib/mapsearch";
/**
 * GET /api/v1/properties/search — filters: q, city, purpose, type, min, max, beds, baths,
 * size, parking, status, open, new, sort, page. Add north/south/east/west or polygon to
 * limit results to a map area (only listings with coordinates qualify).
 */
export const GET = route("public", async ({ q }) => {
  if (q.north || q.polygon) {
    const r = await mapSearch(q);
    return json({ total: r.total, page: r.page, pages: r.pages, rows: r.rows });
  }
  const r = await search(q, 24);
  return json({ total: r.total, page: r.page, pages: Math.ceil(r.total / 24), rows: r.rows });
});
