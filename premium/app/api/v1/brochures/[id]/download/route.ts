import { db, site, origin } from "@/lib/db";
import { digest } from "@/lib/security";
import { z } from "zod";
/** GET /api/v1/brochures/[id]/download?variant=web|print|view|share — records the event and redirects to the file. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = (await params).id;
  const url = new URL(req.url);
  const variant = z.enum(["web", "print", "view", "share"]).catch("web").parse(url.searchParams.get("variant"));
  const b = await db.brochure.findFirst({
    where: { site, published: true, ...(z.string().uuid().safeParse(id).success ? { id } : { slug: id }) },
    include: { versions: { where: { published: true }, orderBy: { version: "desc" }, take: 1 } },
  });
  const v = b?.versions[0];
  if (!b || !v) return new Response("Not found", { status: 404 });
  const ip = req.headers.get("x-real-ip") || "";
  await db.brochureDownload.create({
    data: { brochureId: b.id, versionId: v.id, variant, referrer: (req.headers.get("referer") || "").slice(0, 300) || null, visitor: ip ? digest(ip + ":" + new Date().toISOString().slice(0, 10)).slice(0, 16) : null },
  });
  if (variant === "view" || variant === "share") return Response.json({ ok: true });
  const target = variant === "print" && v.printUrl ? v.printUrl : v.webUrl;
  return Response.redirect(new URL(target, origin), 302);
}
