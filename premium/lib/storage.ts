import { mkdir, writeFile, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { S3Client, PutObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3";
import { uploadTypes } from "./tours";

/**
 * Media and brochure files. Uses S3 when S3_BUCKET is set; otherwise a private
 * directory (MEDIA_DIR, default ./storage) served by /api/v1/media/<file>.
 * Mount MEDIA_DIR on a persistent volume in production.
 */
const dir = () => path.resolve(process.env.MEDIA_DIR || "storage");
const s3 = () =>
  new S3Client({ region: process.env.AWS_REGION || "ca-central-1", endpoint: process.env.S3_ENDPOINT, forcePathStyle: !!process.env.S3_ENDPOINT });

export async function saveFile(base64: string, type: string, prefix = "media") {
  const t = uploadTypes[type];
  if (!t) throw Error("Unsupported file type");
  const data = Buffer.from(base64, "base64");
  if (data.length > t.max) throw Error("File too large");
  if (!t.magic(data)) throw Error("File content does not match its type");
  const name = `${prefix}-${randomUUID()}.${t.ext}`;
  if (process.env.S3_BUCKET)
    await s3().send(new PutObjectCommand({ Bucket: process.env.S3_BUCKET, Key: "public-media/" + name, Body: data, ContentType: type }));
  else {
    await mkdir(dir(), { recursive: true });
    await writeFile(path.join(dir(), name), data);
  }
  return { url: "/api/v1/media/" + name, name, size: data.length };
}

export async function readStored(name: string) {
  if (!/^[\w-]+\.(jpg|png|webp|mp4|pdf)$/.test(name)) return null;
  const type = Object.entries(uploadTypes).find(([, t]) => name.endsWith("." + t.ext))![0];
  try {
    if (process.env.S3_BUCKET) {
      const r = await s3().send(new GetObjectCommand({ Bucket: process.env.S3_BUCKET, Key: "public-media/" + name }));
      return { type, body: Buffer.from(await r.Body!.transformToByteArray()) };
    }
    const file = path.join(dir(), name);
    await stat(file);
    return { type, body: await readFile(file) };
  } catch {
    return null;
  }
}
