import { route, json, deny } from "@/lib/http";
import { db, site } from "@/lib/db";
import { access } from "@/lib/data";
import { currentParameters, ensureParameters, parameterSchemas, clearParameterCache, forClient } from "@/lib/parameters";
import { z } from "zod";
/** GET /api/v1/mortgage/parameters — parameters in force (admins: ?all=1 for every version). */
export const GET = route("public", async ({ q, user }) => {
  if (q.all) {
    deny(user && access(user.role).admin);
    await ensureParameters();
    return json({ rows: await db.financialParameter.findMany({ orderBy: [{ key: "asc" }, { effectiveFrom: "desc" }] }) });
  }
  const p = await currentParameters();
  return json({ ...forClient(p), meta: p.meta }, 200, "public, max-age=300");
});
/** POST /api/v1/mortgage/parameters — add a dated version, or update the status/notes of one. */
export const POST = route("admin", async ({ body, user }) => {
  const x = z
    .object({
      id: z.string().uuid().optional(),
      key: z.enum(["cmhc-insurance", "land-transfer-tax"]),
      effectiveFrom: z.coerce.date(),
      data: z.unknown().optional(),
      source: z.string().min(2).max(300),
      sourceUrl: z.string().url().max(500),
      status: z.enum(["Verified", "Pending Verification", "Superseded"]),
      notes: z.string().max(2000).default(""),
    })
    .parse(body);
  const data = x.data === undefined ? undefined : parameterSchemas[x.key].parse(x.data);
  const row = x.id
    ? await db.financialParameter.update({ where: { id: x.id }, data: { status: x.status, notes: x.notes, source: x.source, sourceUrl: x.sourceUrl, ...(data ? { data: data as any } : {}) } })
    : await db.financialParameter.create({ data: { key: x.key, effectiveFrom: x.effectiveFrom, data: (data ?? deny(false, "Parameter data required", 422)) as any, source: x.source, sourceUrl: x.sourceUrl, status: x.status, notes: x.notes } });
  clearParameterCache();
  await db.audit.create({ data: { site, actor: user!.id, action: "Parameter " + x.key + " " + x.status, target: row.id } });
  return json({ row }, x.id ? 200 : 201);
});
