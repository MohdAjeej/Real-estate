import { route, json } from "@/lib/http";
import { db, site } from "@/lib/db";
/** GET /api/v1/integrations/sync-logs?source=<key>&take=50 */
export const GET = route("admin", async ({ q }) => {
  const source = q.source ? await db.propertyDataSource.findUnique({ where: { site_key: { site, key: q.source } } }) : null;
  const rows = await db.propertySyncLog.findMany({
    where: { site, ...(source ? { sourceId: source.id } : {}) },
    orderBy: { created: "desc" },
    take: Math.min(200, Number(q.take) || 50),
    include: { source: { select: { key: true, name: true } } },
  });
  return json({ rows });
});
