import { route, json, deny } from "@/lib/http";
import { db, site } from "@/lib/db";
import { publishedBrochures, ensureCompanyBrochure } from "@/lib/brochures";
import { access, slug as slugify } from "@/lib/data";
import { z } from "zod";
const file = z.string().max(1600).refine((x) => /^https:\/\/\S+$/.test(x) || /^\/(api\/v1\/media|brochure)\/[\w./-]+$/.test(x), "Use an uploaded file or HTTPS URL");
/** GET /api/v1/brochures — published brochures; administrators may add ?all=1 for versions, downloads and enquiries. */
export const GET = route("public", async ({ q, user }) => {
  if (q.all && user && access(user.role).marketing) {
    await ensureCompanyBrochure();
    const rows = await db.brochure.findMany({
      where: { site },
      orderBy: { created: "asc" },
      include: { versions: { orderBy: { version: "desc" } }, _count: { select: { downloads: true } } },
    });
    const byVariant = await db.brochureDownload.groupBy({ by: ["brochureId", "variant"], _count: true });
    const enquiries = await db.lead.count({ where: { site, OR: [{ campaign: "brochure" }, { details: { path: ["source"], equals: "Brochure" } }] } });
    return json({ rows, byVariant, enquiries });
  }
  return json({ rows: await publishedBrochures() }, 200, "public, max-age=60");
});
/** POST /api/v1/brochures — create a brochure or add a new version (marketing/admin). */
export const POST = route("marketing", async ({ body, user }) => {
  const x = z
    .object({
      brochureId: z.string().uuid().optional(),
      title: z.string().trim().min(2).max(150),
      description: z.string().max(1000).default(""),
      kind: z.enum(["Company", "Property"]).default("Company"),
      propertyId: z.string().uuid().nullish(),
      coverUrl: file.nullish(),
      webUrl: file,
      printUrl: file.nullish(),
      sourceUrl: file.nullish(),
      pageImages: z.array(file).max(200).default([]),
      pages: z.number().int().min(1).max(500),
      label: z.string().max(120).default(""),
      notes: z.string().max(2000).default(""),
      publish: z.boolean().default(false),
      retireOthers: z.boolean().default(true),
    })
    .parse(body);
  if (x.propertyId) deny(await db.property.findFirst({ where: { site, id: x.propertyId } }), "Property not found", 404);
  const out = await db.$transaction(async (tx) => {
    const b = x.brochureId
      ? await tx.brochure.update({ where: { id: x.brochureId }, data: { title: x.title, description: x.description, coverUrl: x.coverUrl ?? undefined, ...(x.publish ? { published: true } : {}) } })
      : await tx.brochure.create({ data: { site, slug: slugify(x.title) + "-" + Date.now().toString(36), title: x.title, description: x.description, kind: x.kind, propertyId: x.propertyId ?? null, coverUrl: x.coverUrl ?? null, published: x.publish } });
    const last = await tx.brochureVersion.findFirst({ where: { brochureId: b.id }, orderBy: { version: "desc" } });
    if (x.publish && x.retireOthers) await tx.brochureVersion.updateMany({ where: { brochureId: b.id }, data: { published: false } });
    const v = await tx.brochureVersion.create({
      data: { brochureId: b.id, version: (last?.version || 0) + 1, label: x.label, webUrl: x.webUrl, printUrl: x.printUrl ?? null, sourceUrl: x.sourceUrl ?? null, pageImages: x.pageImages, pages: x.pages, notes: x.notes, status: "Pending compliance review", published: x.publish, createdBy: user!.id },
    });
    await tx.audit.create({ data: { site, actor: user!.id, action: "Brochure version " + v.version, target: b.id } });
    return { brochure: b, version: v };
  });
  return json(out, 201);
});
