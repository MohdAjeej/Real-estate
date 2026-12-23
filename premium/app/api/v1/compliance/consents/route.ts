import { route, json } from "@/lib/http";
import { db, site } from "@/lib/db";
import { z } from "zod";
const kinds = ["Property advertising", "Seller identification", "Buyer identification", "Sold price disclosure", "Photography", "Testimonial", "Virtual tour"] as const;
/** GET /api/v1/compliance/consents — marketing consent records. */
export const GET = route("crm", async ({ q }) =>
  json({ kinds, rows: await db.marketingConsent.findMany({ where: { site, ...(q.propertyId ? { propertyId: q.propertyId } : {}) }, orderBy: { created: "desc" }, take: 500 }) }),
);
/** POST /api/v1/compliance/consents — record a written consent (reference to the signed document). */
export const POST = route("crm", async ({ body, user }) => {
  const x = z.object({ propertyId: z.string().uuid().nullish(), kind: z.enum(kinds), grantedBy: z.string().trim().min(2).max(150), documentRef: z.string().trim().min(2).max(300), grantedAt: z.coerce.date(), expiresAt: z.coerce.date().nullish(), notes: z.string().max(2000).default("") }).parse(body);
  const row = await db.marketingConsent.create({ data: { site, ...x, propertyId: x.propertyId ?? null, expiresAt: x.expiresAt ?? null, recordedBy: user!.id } });
  await db.audit.create({ data: { site, actor: user!.id, action: "Consent " + x.kind, target: row.id } });
  return json({ row }, 201);
});
