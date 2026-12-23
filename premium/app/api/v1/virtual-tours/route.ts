import { route, json, deny } from "@/lib/http";
import { db, site } from "@/lib/db";
import { tourInput } from "@/lib/tours";
import { saveTour, canManage, tourInclude } from "@/lib/tour-store";
import { access } from "@/lib/data";
/** GET /api/v1/virtual-tours — tours the signed-in staff member can manage. */
export const GET = route("crm", async ({ user, q }) => {
  const a = access(user!.role);
  const tours = await db.propertyVirtualTour.findMany({
    where: { site, ...(q.propertyId ? { propertyId: q.propertyId } : {}) },
    orderBy: { updated: "desc" },
    include: tourInclude,
    take: 200,
  });
  if (a.manager) return json({ tours });
  const mine = new Set((await db.property.findMany({ where: { site, agentId: user!.id }, select: { id: true } })).map((p) => p.id));
  return json({ tours: tours.filter((t) => mine.has(t.propertyId)) });
});
/** POST /api/v1/virtual-tours — create a tour with rooms, panoramas and floor plans. */
export const POST = route("crm", async ({ body, user }) => {
  const input = tourInput.parse(body);
  deny(await canManage(user!, input.propertyId));
  return json({ tour: await saveTour(input, user!.id) }, 201);
});
