import { route, json } from "@/lib/http";
import { currentRates } from "@/lib/rates";
import { db, site } from "@/lib/db";
import { z } from "zod";
/** GET /api/v1/mortgage/rates — latest Bank of Canada posted rates (auto-refreshed every 12 h). */
export const GET = route("public", async () => json(await currentRates(), 200, "public, max-age=900"));
/** POST /api/v1/mortgage/rates {key,label,rate,observedOn} — admin manual reference rate (clearly flagged manual). */
export const POST = route("admin", async ({ body, user }) => {
  const x = z.object({ key: z.string().regex(/^manual-[\w-]{1,40}$/), label: z.string().min(2).max(100), rate: z.number().min(0).max(30), termYears: z.number().min(0).max(10).nullish(), observedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), sourceUrl: z.string().url().startsWith("https://") }).parse(body);
  const data = { key: x.key, label: x.label, rate: x.rate, termYears: x.termYears ?? null, observedOn: new Date(x.observedOn), fetchedAt: new Date(), source: "Manual entry", sourceUrl: x.sourceUrl, manual: true };
  await db.mortgageRate.upsert({ where: { seriesId: x.key }, create: { seriesId: x.key, ...data }, update: data });
  await db.audit.create({ data: { site, actor: user!.id, action: "Manual rate", target: x.key + "=" + x.rate } });
  return json({ ok: true });
});
