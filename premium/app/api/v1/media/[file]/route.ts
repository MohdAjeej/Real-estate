import { readStored } from "@/lib/storage";
/** GET /api/v1/media/[file] — serves uploaded media (supports range requests for video). */
export async function GET(req: Request, { params }: { params: Promise<{ file: string }> }) {
  const f = await readStored((await params).file);
  if (!f) return new Response("Not found", { status: 404 });
  const headers: Record<string, string> = { "Content-Type": f.type, "Cache-Control": "public, max-age=86400", "Accept-Ranges": "bytes", "X-Content-Type-Options": "nosniff" };
  const range = req.headers.get("range")?.match(/^bytes=(\d*)-(\d*)$/);
  if (range) {
    const size = f.body.length;
    const start = range[1] ? Number(range[1]) : size - Number(range[2]);
    const end = range[1] && range[2] ? Math.min(size - 1, Number(range[2])) : size - 1;
    if (start >= size || start < 0 || end < start) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
    return new Response(new Uint8Array(f.body.subarray(start, end + 1)), { status: 206, headers: { ...headers, "Content-Range": `bytes ${start}-${end}/${size}`, "Content-Length": String(end - start + 1) } });
  }
  return new Response(new Uint8Array(f.body), { headers: { ...headers, "Content-Length": String(f.body.length) } });
}
