import { route, json } from "@/lib/http";
import { saveFile } from "@/lib/storage";
import { db, site } from "@/lib/db";
import { z } from "zod";
/** POST /api/v1/media {name, type, data(base64)} — staff upload for tour videos, 360° photos, floor plans, thumbnails and brochures. */
export const POST = route(
  "crm",
  async ({ body, user }) => {
    const x = z.object({ name: z.string().max(200), type: z.string().max(60), data: z.string().max(82e6), prefix: z.enum(["tour", "pano", "plan", "thumb", "brochure", "cover", "media"]).default("media") }).parse(body);
    const saved = await saveFile(x.data, x.type, x.prefix);
    await db.audit.create({ data: { site, actor: user!.id, action: "Upload " + x.prefix, target: saved.name } });
    return json(saved, 201);
  },
  { maxBody: 85e6 },
);
