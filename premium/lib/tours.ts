import { z } from "zod";

export const tourKinds = ["YouTube", "Matterport", "MP4", "Panorama", "Drone", "Cinematic"] as const;
export const roomNames = [
  "Exterior",
  "Entrance",
  "Living room",
  "Kitchen",
  "Dining room",
  "Primary bedroom",
  "Bedroom 2",
  "Bedroom 3",
  "Bedroom 4",
  "Bathroom",
  "Ensuite",
  "Basement",
  "Backyard",
  "Garage",
  "Balcony",
  "Terrace",
  "Office",
  "Laundry",
  "Family room",
] as const;

export function youtubeId(url: string) {
  try {
    const u = new URL(url);
    if (u.hostname === "youtu.be") return u.pathname.slice(1).split("/")[0] || null;
    if (!/(^|\.)youtube(-nocookie)?\.com$/.test(u.hostname)) return null;
    if (u.pathname.startsWith("/shorts/") || u.pathname.startsWith("/embed/") || u.pathname.startsWith("/live/"))
      return u.pathname.split("/")[2] || null;
    return u.searchParams.get("v");
  } catch {
    return null;
  }
}
export function matterportId(url: string) {
  try {
    const u = new URL(url);
    if (!/(^|\.)matterport\.com$/.test(u.hostname)) return null;
    return u.searchParams.get("m");
  } catch {
    return null;
  }
}
/** Privacy-enhanced embed URL for the player, or null for direct media. */
export function embedUrl(kind: string, url: string, start?: number | null) {
  if (kind === "YouTube") {
    const id = youtubeId(url);
    return id && /^[\w-]{6,20}$/.test(id)
      ? `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1&playsinline=1&enablejsapi=1${start ? "&start=" + start : ""}`
      : null;
  }
  if (kind === "Matterport") {
    const id = matterportId(url);
    return id && /^[\w]{6,20}$/.test(id) ? `https://my.matterport.com/show/?m=${id}&play=1&qs=1` : null;
  }
  return null;
}
export function youtubeThumb(url: string) {
  const id = youtubeId(url);
  return id && /^[\w-]{6,20}$/.test(id) ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : null;
}

const mediaUrl = z
  .string()
  .trim()
  .max(1600)
  .refine((x) => /^https:\/\/\S+$/.test(x) || /^\/api\/v1\/media\/[\w.-]+$/.test(x) || /^\/(tours|photos)\/[\w./-]+$/.test(x), "Use an HTTPS URL or an uploaded file");

export const tourInput = z
  .object({
    propertyId: z.string().uuid(),
    title: z.string().trim().min(2).max(150),
    description: z.string().max(3000).default(""),
    kind: z.enum(tourKinds),
    url: mediaUrl,
    thumbnail: mediaUrl.nullish(),
    published: z.boolean().default(false),
    /** Confirms the media shows this property and the brokerage holds the rights. */
    authorized: z.boolean().default(false),
    order: z.number().int().min(0).max(100).default(0),
    rooms: z
      .array(
        z.object({
          name: z.enum(roomNames),
          description: z.string().max(600).default(""),
          startSeconds: z.number().int().min(0).max(86400).nullish(),
          mediaUrl: mediaUrl.nullish(),
          floorPlan: z.number().int().min(0).max(10).nullish(),
          planX: z.number().min(0).max(1).nullish(),
          planY: z.number().min(0).max(1).nullish(),
        }),
      )
      .max(40)
      .default([]),
    panoramas: z
      .array(z.object({ url: mediaUrl, title: z.string().max(150).default(""), room: z.enum(roomNames).nullish(), initialYaw: z.number().min(-180).max(180).default(0) }))
      .max(60)
      .default([]),
    floorPlans: z
      .array(z.object({ level: z.string().trim().min(1).max(60), title: z.string().max(150).default(""), imageUrl: mediaUrl, areaSqft: z.number().int().positive().max(100000).nullish() }))
      .max(10)
      .default([]),
  })
  .refine((x) => !x.published || x.authorized, { path: ["published"], message: "Confirm the media is authentic and authorized before publishing" })
  .refine((x) => x.kind !== "YouTube" || youtubeId(x.url), { path: ["url"], message: "Enter a YouTube video or Shorts link" })
  .refine((x) => x.kind !== "Matterport" || matterportId(x.url), { path: ["url"], message: "Enter a my.matterport.com/show/?m= link" });
export type TourInput = z.infer<typeof tourInput>;

export const uploadTypes: Record<string, { ext: string; max: number; magic: (b: Buffer) => boolean }> = {
  "image/jpeg": { ext: "jpg", max: 15e6, magic: (b) => b[0] === 0xff && b[1] === 0xd8 },
  "image/png": { ext: "png", max: 15e6, magic: (b) => b.subarray(1, 4).toString() === "PNG" },
  "image/webp": { ext: "webp", max: 15e6, magic: (b) => b.subarray(8, 12).toString() === "WEBP" },
  "video/mp4": { ext: "mp4", max: 60e6, magic: (b) => b.subarray(4, 8).toString() === "ftyp" },
  "application/pdf": { ext: "pdf", max: 40e6, magic: (b) => b.subarray(0, 5).toString() === "%PDF-" },
};
