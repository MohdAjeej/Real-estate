import { route, json, deny } from "@/lib/http";
import { nearby, amenities, amenityTypes } from "@/lib/mapsearch";
import { db, published } from "@/lib/db";
import { z } from "zod";
/**
 * GET /api/v1/properties/nearby?lat=&lng=&radius=km  or  ?id=<property id>
 * Add &amenity=Schools|Hospitals|Transit|Parks|Groceries|Pharmacies for Google Places results.
 */
export const GET = route("public", async ({ q }) => {
  let center: { lat: number; lng: number } | null = null;
  let exclude: string | undefined;
  if (q.id) {
    const p = await db.property.findFirst({ where: { ...published, demo: false, id: z.string().uuid().parse(q.id) }, select: { id: true, lat: true, lng: true } });
    deny(p && p.lat != null && p.lng != null, "This property has no published location", 404);
    center = { lat: p!.lat!, lng: p!.lng! };
    exclude = p!.id;
  } else center = { lat: z.coerce.number().min(-90).max(90).parse(q.lat), lng: z.coerce.number().min(-180).max(180).parse(q.lng) };
  const km = Math.min(25, Math.max(0.2, Number(q.radius) || 3));
  if (q.amenity) {
    deny(Object.hasOwn(amenityTypes, q.amenity), "Unknown amenity category", 422);
    return json(await amenities(center, q.amenity, km * 1000), 200, "public, max-age=3600");
  }
  return json({ center, radiusKm: km, rows: await nearby(center, km, exclude) });
});
