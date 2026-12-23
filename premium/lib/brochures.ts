import { db, site } from "./db";
import { existsSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

export const companySlug = "harbour-company-brochure";
const pub = (p: string) => path.join(process.cwd(), "public", p.replace(/^\//, ""));

/**
 * Registers the generated 24-page company brochure (public/brochure/*) as
 * version 1 if the files exist. Its status starts as "Pending compliance review".
 */
export async function ensureCompanyBrochure() {
  const web = "/brochure/harbour-brochure-web.pdf";
  if (!existsSync(pub(web))) return null;
  const pages = existsSync(pub("/brochure/pages"))
    ? readdirSync(pub("/brochure/pages")).filter((f) => /^\d+\.webp$/.test(f)).sort().map((f) => "/brochure/pages/" + f)
    : [];
  const b = await db.brochure.upsert({
    where: { site_slug: { site, slug: companySlug } },
    create: {
      site,
      slug: companySlug,
      title: "Harbour — Greater Toronto Real Estate Guide",
      description: "Our 24-page guide to buying, selling, renting and investing across Brampton and the Greater Toronto Area.",
      kind: "Company",
      coverUrl: pages[0] || null,
      published: true,
    },
    update: {},
  });
  const count = await db.brochureVersion.count({ where: { brochureId: b.id } });
  if (!count)
    await db.brochureVersion.create({
      data: {
        brochureId: b.id,
        version: 1,
        label: "2026 edition — draft for review",
        webUrl: web,
        printUrl: existsSync(pub("/brochure/harbour-brochure-print.pdf")) ? "/brochure/harbour-brochure-print.pdf" : null,
        sourceUrl: existsSync(pub("/brochure/source/index.html")) ? "/brochure/source/index.html" : null,
        pageImages: pages,
        pages: pages.length || 24,
        sizeBytes: statSync(pub(web)).size,
        notes: "Redesigned from the supplied 24-page reference booklet. Brokerage details and agent photos pending.",
        status: "Pending compliance review",
        published: true,
      },
    });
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
