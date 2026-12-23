import { db, site } from "./db";
import { access } from "./data";
import type { TourInput } from "./tours";

export const tourInclude = {
  rooms: { orderBy: { order: "asc" as const } },
  panoramas: { orderBy: { order: "asc" as const } },
  floorPlans: { orderBy: { order: "asc" as const } },
};

/** Agents may manage tours only for listings assigned to them. */
export async function canManage(user: { id: string; role: string }, propertyId: string) {
  const a = access(user.role);
  if (!a.crm) return false;
  const p = await db.property.findFirst({ where: { site, id: propertyId, deleted: null }, select: { agentId: true } });
  return !!p && (a.manager || p.agentId === user.id);
}

export async function saveTour(input: TourInput, actor: string, id?: string) {
  return db.$transaction(async (tx) => {
    const data = {
      site,
      propertyId: input.propertyId,
      title: input.title,
      description: input.description,
      kind: input.kind,
      url: input.url,
      thumbnail: input.thumbnail || null,
      published: input.published,
      authorized: input.authorized,
      order: input.order,
    };
    const tour = id
      ? await tx.propertyVirtualTour.update({ where: { id }, data })
      : await tx.propertyVirtualTour.create({ data: { ...data, createdBy: actor } });
    // Replace child collections atomically.
    await tx.panoramaImage.deleteMany({ where: { tourId: tour.id } });
    await tx.virtualTourRoom.deleteMany({ where: { tourId: tour.id } });
    await tx.floorPlan.deleteMany({ where: { tourId: tour.id } });
    const plans = [];
    for (const [order, f] of input.floorPlans.entries())
      plans.push(await tx.floorPlan.create({ data: { tourId: tour.id, order, level: f.level, title: f.title, imageUrl: f.imageUrl, areaSqft: f.areaSqft ?? null } }));
    const rooms: Record<string, string> = {};
    for (const [order, r] of input.rooms.entries()) {
      const row = await tx.virtualTourRoom.create({
        data: {
          tourId: tour.id,
          order,
          name: r.name,
          description: r.description,
          startSeconds: r.startSeconds ?? null,
          mediaUrl: r.mediaUrl ?? null,
          floorPlanId: r.floorPlan != null ? plans[r.floorPlan]?.id ?? null : null,
          planX: r.planX ?? null,
          planY: r.planY ?? null,
        },
      });
      rooms[r.name] = row.id;
    }
    for (const [order, p] of input.panoramas.entries())
      await tx.panoramaImage.create({ data: { tourId: tour.id, order, url: p.url, title: p.title, initialYaw: p.initialYaw, roomId: p.room ? rooms[p.room] ?? null : null } });
    await tx.audit.create({ data: { site, actor, action: id ? "Update tour" : "Create tour", target: tour.id } });
    return tx.propertyVirtualTour.findUniqueOrThrow({ where: { id: tour.id }, include: tourInclude });
  });
}
