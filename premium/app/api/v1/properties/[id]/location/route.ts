import { route, json, deny } from "@/lib/http";
import { canManage } from "@/lib/tour-store";
import { db, site, published } from "@/lib/db";
import { z } from "zod";
/** GET /api/v1/properties/[id]/location — the permitted location for a listing (id or slug). */
export const GET = route<{ id: string }>("public", async ({ params }) => {
  const id = params.id;
  const p = await db.property.findFirst({
    where: { ...published, ...(z.string().uuid().safeParse(id).success ? { id } : { slug: id }) },
    select: { id: true, address: true, city: true, postal: true, lat: true, lng: true, demo: true },
  });
  deny(p, "Not found", 404);
  const [loc, coords] = await Promise.all([
    db.propertyLocation.findUnique({ where: { propertyId: p!.id } }),
    db.propertyCoordinates.findUnique({ where: { propertyId: p!.id } }),
  ]);
  const display = p!.demo || p!.lat == null ? "Hidden" : loc?.display || "Exact";
  const round = (n: number) => Math.round(n * 100) / 100;
  return json({
    id: p!.id,
    display,
    address: display === "Exact" ? `${p!.address}, ${p!.city}, ON ${p!.postal}`.trim() : p!.city,
    lat: display === "Hidden" ? null : display === "Approximate" ? round(p!.lat!) : p!.lat,
    lng: display === "Hidden" ? null : display === "Approximate" ? round(p!.lng!) : p!.lng,
    accuracy: coords?.accuracy || null,
    source: coords?.source || null,
    neighbourhood: loc?.neighbourhood || null,
    note: p!.demo ? "Illustrative example: no location is shown." : display === "Hidden" ? "Location available on request." : display === "Approximate" ? "Approximate location (about 1 km)." : null,
    site: site,
  });
});

/** PATCH /api/v1/properties/[id]/location {display, neighbourhood?} — set how a listing's location may be shown. */
export const PATCH = route<{ id: string }>("crm", async ({ params, body, user }) => {
  const x = z.object({ display: z.enum(["Exact", "Approximate", "Hidden"]), neighbourhood: z.string().trim().max(120).nullish() }).parse(body);
  const id = z.string().uuid().parse(params.id);
  deny(await canManage(user!, id));
  const row = await db.propertyLocation.upsert({
    where: { propertyId: id },
    create: { site, propertyId: id, display: x.display, neighbourhood: x.neighbourhood ?? null },
    update: { display: x.display, ...(x.neighbourhood !== undefined ? { neighbourhood: x.neighbourhood } : {}) },
  });
  await db.audit.create({ data: { site, actor: user!.id, action: "Location display " + x.display, target: id } });
  return json({ row });
});
