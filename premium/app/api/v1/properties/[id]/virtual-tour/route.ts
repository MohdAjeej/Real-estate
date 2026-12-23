import { route, json, deny } from "@/lib/http";
import { db, site, published } from "@/lib/db";
import { tourInclude } from "@/lib/tour-store";
import { embedUrl } from "@/lib/tours";
import { z } from "zod";
/** GET /api/v1/properties/[id]/virtual-tour — published, authorized tours for a listing (id or slug). */
export const GET = route<{ id: string }>("public", async ({ params }) => {
  const p = await db.property.findFirst({
    where: { ...published, ...(z.string().uuid().safeParse(params.id).success ? { id: params.id } : { slug: params.id }) },
    select: { id: true, slug: true, title: true },
  });
  deny(p, "Not found", 404);
  const tours = await db.propertyVirtualTour.findMany({
    where: { site, propertyId: p!.id, published: true, authorized: true },
    orderBy: { order: "asc" },
    include: tourInclude,
  });
  return json({ property: p, tours: tours.map((t) => ({ ...t, embed: embedUrl(t.kind, t.url) })) });
});
