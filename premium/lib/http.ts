import { z } from "zod";
import { current } from "@/auth";
import { origin } from "./db";
import { limit } from "./security";
import { access } from "./data";

export const json = (x: unknown, status = 200, cache = "private, no-store") =>
  Response.json(x, { status, headers: { "Cache-Control": cache } });

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}
export function deny(ok: unknown, message = "Permission denied", status = 403): asserts ok {
  if (!ok) throw new HttpError(status, message);
}

export type Role = "public" | "user" | "staff" | "crm" | "manager" | "admin" | "marketing";

/**
 * Wraps a route handler with the same protections as the main API:
 * same-origin JSON for writes, rate limiting, role checks and uniform errors.
 */
export function route<P = Record<string, string>>(
  role: Role,
  fn: (ctx: {
    req: Request;
    url: URL;
    q: Record<string, string>;
    body: Record<string, any>;
    params: P;
    user: Awaited<ReturnType<typeof current>>;
  }) => Promise<Response>,
  opts: { maxBody?: number } = {},
) {
  return async (req: Request, ctx: { params: Promise<P> }) => {
    try {
      const url = new URL(req.url);
      const write = req.method !== "GET" && req.method !== "HEAD";
      const ip = req.headers.get("x-real-ip") || "local";
      let body: Record<string, any> = {};
      if (write) {
        deny(req.headers.get("origin") === origin, "Origin mismatch", 400);
        deny(req.headers.get("content-type")?.startsWith("application/json"), "JSON required", 415);
        await limit("write:" + ip, 100);
        const raw = await req.text();
        deny(raw.length < (opts.maxBody || 1000000), "Request too large", 413);
        body = raw ? z.record(z.string(), z.any()).parse(JSON.parse(raw)) : {};
      } else await limit("read:" + ip, 240);
      const user = await current();
      if (role !== "public") {
        deny(user, "Please sign in first", 401);
        const a = access(user!.role);
        const allowed =
          role === "user" ||
          (role === "staff" && a.staff) ||
          (role === "crm" && a.crm) ||
          (role === "manager" && a.manager) ||
          (role === "admin" && a.admin) ||
          (role === "marketing" && a.marketing);
        deny(allowed);
      }
      return await fn({ req, url, q: Object.fromEntries(url.searchParams), body, params: ctx ? await ctx.params : ({} as P), user });
    } catch (e: any) {
      if (e instanceof HttpError) return json({ error: e.message }, e.status);
      if (e instanceof SyntaxError) return json({ error: "Invalid JSON" }, 400);
      if (e instanceof z.ZodError)
        return json({ error: e.issues.map((i) => i.path.join(".") + " " + i.message).join(" · ").slice(0, 400) }, 422);
      if (e?.code === "P2025") return json({ error: "Not found" }, 404);
      if (e?.code === "P2002") return json({ error: "Duplicate record" }, 409);
      if (e?.message?.startsWith("Too many")) return json({ error: e.message }, 429);
      console.error(e);
      return json({ error: "Please check the input and your permissions." }, 400);
    }
  };
}
