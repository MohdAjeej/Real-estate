import { route, json } from "@/lib/http";
import { db } from "@/lib/db";
import { series } from "@/lib/rates";
/** GET /api/v1/mortgage/rates/history?series=V80691335&limit=104 */
export const GET = route("public", async ({ q }) => {
  const ids = q.series ? q.series.split(",").filter((s) => series.some((x) => x.id === s)) : series.map((s) => s.id);
  const rows = await db.mortgageRateHistory.findMany({
    where: { seriesId: { in: ids } },
    orderBy: { observedOn: "desc" },
    take: Math.min(2000, Number(q.limit) || 208),
  });
  return json({ series: series.filter((s) => ids.includes(s.id)), rows: rows.map((r) => ({ seriesId: r.seriesId, observedOn: r.observedOn.toISOString().slice(0, 10), rate: Number(r.rate) })) }, 200, "public, max-age=900");
});
