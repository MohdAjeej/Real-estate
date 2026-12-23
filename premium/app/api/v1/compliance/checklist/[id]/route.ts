import { route, json } from "@/lib/http";
import { db, site } from "@/lib/db";
import { statuses } from "@/lib/compliance";
import { z } from "zod";
/** PATCH /api/v1/compliance/checklist/[id] — record a review; every change is kept in ComplianceReview. */
export const PATCH = route<{ id: string }>("admin", async ({ params, body, user }) => {
  const x = z.object({ status: z.enum(statuses), evidence: z.string().max(4000).optional(), pending: z.string().max(2000).optional(), approval: z.string().max(200).optional(), notes: z.string().max(4000).default("") }).parse(body);
  const old = await db.complianceRequirement.findFirstOrThrow({ where: { site, id: z.string().uuid().parse(params.id) } });
  const [row] = await db.$transaction([
    db.complianceRequirement.update({ where: { id: old.id }, data: { status: x.status, evidence: x.evidence ?? old.evidence, pending: x.pending ?? old.pending, approval: x.approval ?? old.approval, reviewer: user!.name, reviewedAt: new Date() } }),
    db.complianceReview.create({ data: { requirementId: old.id, status: x.status, notes: x.notes, reviewer: user!.name, reviewerId: user!.id } }),
    db.audit.create({ data: { site, actor: user!.id, action: "Compliance " + x.status, target: old.code } }),
  ]);
  return json({ row });
});
