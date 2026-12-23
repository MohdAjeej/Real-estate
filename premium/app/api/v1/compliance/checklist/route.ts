import { route, json } from "@/lib/http";
import { ensureChecklist, statuses } from "@/lib/compliance";
/** GET /api/v1/compliance/checklist — RECO advertising checklist with review history. */
export const GET = route("staff", async () => {
  const rows = await ensureChecklist();
  const summary = Object.fromEntries(statuses.map((s) => [s, rows.filter((r) => r.status === s).length]));
  return json({ rows, summary, statuses, notice: "This checklist tracks implementation work. It is not a RECO approval or a legal opinion." });
});
