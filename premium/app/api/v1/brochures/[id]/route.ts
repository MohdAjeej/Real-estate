import { route, json, deny } from "@/lib/http";
import { db, site } from "@/lib/db";
import { access } from "@/lib/data";
import { z } from "zod";
const isId = (s: string) => z.string().uuid().safeParse(s).success;
/** GET /api/v1/brochures/[id] — a brochure (id or slug) with its published version. */
export const GET = route<{ id: string }>("public", async ({ params, user }) => {
  const staff = !!user && access(user.role).marketing;
  const b = await db.brochure.findFirst({
    where: { site, ...(isId(params.id) ? { id: params.id } : { slug: params.id }), ...(staff ? {} : { published: true }) },
    include: { versions: { where: staff ? {} : { published: true }, orderBy: { version: "desc" } } },
  });
  deny(b && b.versions.length, "Not found", 404);
  return json({ brochure: b });
});
/** PATCH /api/v1/brochures/[id] {published?, versionId?, versionPublished?, status?} — publish, unpublish or approve. */
export const PATCH = route<{ id: string }>("marketing", async ({ params, body, user }) => {
  const x = z.object({ published: z.boolean().optional(), versionId: z.string().uuid().optional(), versionPublished: z.boolean().optional(), status: z.enum(["Draft", "Pending compliance review", "Approved", "Retired"]).optional() }).parse(body);
  const b = await db.brochure.findFirstOrThrow({ where: { site, id: z.string().uuid().parse(params.id) } });
  if (x.status === "Approved") deny(access(user!.role).admin, "Only an administrator can record approval");
  await db.$transaction(async (tx) => {
    if (x.published != null) await tx.brochure.update({ where: { id: b.id }, data: { published: x.published } });
    if (x.versionId) {
      const v = await tx.brochureVersion.findFirstOrThrow({ where: { id: x.versionId, brochureId: b.id } });
      if (x.versionPublished) await tx.brochureVersion.updateMany({ where: { brochureId: b.id }, data: { published: false } });
      await tx.brochureVersion.update({ where: { id: v.id }, data: { ...(x.versionPublished != null ? { published: x.versionPublished } : {}), ...(x.status ? { status: x.status } : {}) } });
    }
    await tx.audit.create({ data: { site, actor: user!.id, action: "Brochure update", target: b.id + " " + JSON.stringify(x) } });
  });
  return json({ ok: true });
});
