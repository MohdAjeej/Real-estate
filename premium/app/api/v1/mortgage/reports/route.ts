import { route, json } from "@/lib/http";
import { db, site } from "@/lib/db";
/** GET /api/v1/mortgage/reports — anonymous calculator usage (no personal data is stored). */
export const GET = route("admin", async ({ q }) => {
  const days = Math.min(365, Math.max(1, Number(q.days) || 30));
  const since = new Date(Date.now() - days * 86400000);
  const where = { site, created: { gte: since } };
  const [total, byKind, byFrequency, bySource, avg, recent, perDay] = await Promise.all([
    db.mortgageCalculation.count({ where }),
    db.mortgageCalculation.groupBy({ by: ["kind"], where, _count: true }),
    db.mortgageCalculation.groupBy({ by: ["frequency"], where: { ...where, kind: "Payment" }, _count: true }),
    db.mortgageCalculation.groupBy({ by: ["rateSource"], where, _count: true }),
    db.mortgageCalculation.aggregate({ where: { ...where, kind: "Payment" }, _avg: { price: true, rate: true } }),
    db.mortgageCalculation.findMany({ where, orderBy: { created: "desc" }, take: 25, select: { id: true, created: true, kind: true, price: true, rate: true, frequency: true, rateSource: true, outputs: true } }),
    db.$queryRaw<{ day: Date; n: bigint }[]>`SELECT date_trunc('day', created) AS day, count(*) AS n FROM "MortgageCalculation" WHERE site = ${site} AND created >= ${since} GROUP BY 1 ORDER BY 1`,
  ]);
  return json({
    days,
    total,
    byKind: byKind.map((k) => ({ kind: k.kind, count: k._count })),
    byFrequency: byFrequency.map((k) => ({ frequency: k.frequency, count: k._count })),
    bySource: bySource.map((k) => ({ source: k.rateSource, count: k._count })),
    averagePrice: avg._avg.price ? Math.round(Number(avg._avg.price)) : null,
    averageRate: avg._avg.rate ? Number(Number(avg._avg.rate).toFixed(3)) : null,
    perDay: perDay.map((d) => ({ day: d.day.toISOString().slice(0, 10), count: Number(d.n) })),
    recent: recent.map((r) => ({ ...r, price: r.price ? Number(r.price) : null, rate: r.rate ? Number(r.rate) : null })),
  });
});
