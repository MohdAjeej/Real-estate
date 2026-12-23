import { route, json } from "@/lib/http";
import { syncSource, registry, type SourceKey } from "@/lib/feeds";
import { z } from "zod";
/** POST /api/v1/integrations/property-feeds/sync {source} — run a synchronization now. */
export const POST = route("admin", async ({ body }) => {
  const source = z.enum(registry.map((r) => r.key) as [SourceKey, ...SourceKey[]]).parse(body.source);
  const result = await syncSource(source, "Manual");
  return json(result, result.status === "Failed" ? 502 : 200);
});
