import { route, json } from "@/lib/http";
import { syncRates } from "@/lib/rates";
import { db, site } from "@/lib/db";
/** POST /api/v1/mortgage/rates/sync — fetch the latest Valet observations now. */
export const POST = route("admin", async ({ user }) => {
  const r = await syncRates(52);
  await db.audit.create({ data: { site, actor: user!.id, action: "Rate sync", target: r.results.filter((x) => x.ok).length + "/" + r.results.length } });
  return json(r);
});
