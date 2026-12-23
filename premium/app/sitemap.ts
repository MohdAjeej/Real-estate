import type { MetadataRoute } from "next";
import { cities, slug } from "@/lib/data";
import { db, origin, visible, site } from "@/lib/db";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const listings = await db.property.findMany({
    where: { ...visible, demo: false },
    select: { slug: true, updated: true },
    take: 49000,
  });
  const tourIds = await db.propertyVirtualTour.findMany({ where: { site, published: true, authorized: true }, select: { propertyId: true }, distinct: ["propertyId"] });
  const tours = await db.property.findMany({ where: { ...visible, demo: false, id: { in: tourIds.map((t) => t.propertyId) } }, select: { slug: true } });
  return [
    ...[
      "",
      "buy",
      "sell",
      "rent",
      "properties",
      "pre-construction",
      "communities",
      "open-houses",
      "luxury",
      "blog",
      "calculator",
      "insights",
      "about",
      "contact",
      "agents",
      "consultation",
      "invest",
      "approval",
      "valuation",
      "landlord",
      "privacy",
      "terms",
      "properties/map",
      "brochure",
      "resources/reco-information-guide",
      ...Object.keys(cities).map((n) => "communities/" + slug(n)),
    ].map((path) => ({ url: origin + "/" + path })),
    ...tours.map((t) => ({ url: origin + "/properties/" + t.slug + "/virtual-tour" })),
    ...listings.map((x) => ({
      url: origin + "/property/" + x.slug,
      lastModified: x.updated,
    })),
  ];
}
