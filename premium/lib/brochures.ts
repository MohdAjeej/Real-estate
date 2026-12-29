import { db, site } from "./db";
import { existsSync, statSync } from "node:fs";
import path from "node:path";

/** Existing record key; not shown to visitors. */
export const companySlug = "harbour-company-brochure";
const pub = (p: string) => path.join(process.cwd(), "public", p.replace(/^\//, ""));

const file = "/brochures/SUMAN_Homes_Premium_24_Page_Brochure.pdf";
const title = "SUMAN Homes: The Home Collection";
const description = "A 24-page property inspiration guide with interiors, outdoor spaces and floor plan concepts. Images are AI-generated illustrations, not a live listing.";

/**
 * Registers the SUMAN Homes brochure as a version of the company brochure, once.
 * Earlier versions are kept but unpublished, so downloads use this file.
 * Its status starts as "Pending compliance review".
 */
export async function ensureCompanyBrochure() {
  if (!existsSync(pub(file))) return null;
  const b = await db.brochure.upsert({
    where: { site_slug: { site, slug: companySlug } },
    create: { site, slug: companySlug, title, description, kind: "Company", published: true },
    update: {},
    include: { versions: { select: { version: true, webUrl: true } } },
  });
  if (b.versions.some((v) => v.webUrl === file)) return b;
  await db.$transaction([
    db.brochureVersion.updateMany({ where: { brochureId: b.id }, data: { published: false } }),
    db.brochure.update({ where: { id: b.id }, data: { title, description, coverUrl: null } }),
    db.brochureVersion.create({
      data: {
        brochureId: b.id,
        version: Math.max(0, ...b.versions.map((v) => v.version)) + 1,
        label: "SUMAN Homes premium edition",
        webUrl: file,
        pageImages: [],
        pages: 24,
        sizeBytes: statSync(pub(file)).size,
        notes: "Supplied by the broker. Concept imagery; brokerage review required.",
        status: "Pending compliance review",
        published: true,
      },
    }),
  ]);
  return b;
}

export async function publishedBrochures() {
  await ensureCompanyBrochure();
  const rows = await db.brochure.findMany({
    where: { site, published: true },
    orderBy: { created: "asc" },
    include: { versions: { where: { published: true }, orderBy: { version: "desc" }, take: 1 } },
  });
  return rows.filter((b) => b.versions.length);
}
