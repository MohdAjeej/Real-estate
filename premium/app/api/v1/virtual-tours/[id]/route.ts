import { route, json, deny } from "@/lib/http";
import { db, site } from "@/lib/db";
import { tourInput } from "@/lib/tours";
import { saveTour, canManage, tourInclude } from "@/lib/tour-store";
import { z } from "zod";
const find = async (id: string) =>
  db.propertyVirtualTour.findFirstOrThrow({ where: { site, id: z.string().uuid().parse(id) }, include: tourInclude });
/** PATCH /api/v1/virtual-tours/[id] — partial update (e.g. {published:false}) or full replacement. */
export const PATCH = route<{ id: string }>("crm", async ({ params, body, user }) => {
  const old = await find(params.id);
  deny(await canManage(user!, old.propertyId));
  const merged = {
    propertyId: old.propertyId,
    title: old.title,
    description: old.description,
    kind: old.kind,
    url: old.url,
    thumbnail: old.thumbnail,
    published: old.published,
    authorized: old.authorized,
    order: old.order,
    rooms: old.rooms.map((r) => ({ name: r.name, description: r.description, startSeconds: r.startSeconds, mediaUrl: r.mediaUrl, planX: r.planX, planY: r.planY, floorPlan: r.floorPlanId ? old.floorPlans.findIndex((f) => f.id === r.floorPlanId) : null })),
    panoramas: old.panoramas.map((p) => ({ url: p.url, title: p.title, initialYaw: p.initialYaw, room: old.rooms.find((r) => r.id === p.roomId)?.name ?? null })),
    floorPlans: old.floorPlans.map((f) => ({ level: f.level, title: f.title, imageUrl: f.imageUrl, areaSqft: f.areaSqft })),
    ...body,
  };
  const input = tourInput.parse(merged);
  deny(input.propertyId === old.propertyId || (await canManage(user!, input.propertyId)));
  return json({ tour: await saveTour(input, user!.id, old.id) });
});
/** DELETE /api/v1/virtual-tours/[id] — removes the tour and its rooms, panoramas and plans. */
export const DELETE = route<{ id: string }>("crm", async ({ params, user }) => {
  const old = await find(params.id);
  deny(await canManage(user!, old.propertyId));
  await db.$transaction([
    db.propertyVirtualTour.delete({ where: { id: old.id } }),
    db.audit.create({ data: { site, actor: user!.id, action: "Delete tour", target: old.id } }),
  ]);
  return json({ ok: true });
});
