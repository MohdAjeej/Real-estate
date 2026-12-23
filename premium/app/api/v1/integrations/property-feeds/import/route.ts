import { route, json } from "@/lib/http";
import { importCsv } from "@/lib/feeds";
import { z } from "zod";
/** POST /api/v1/integrations/property-feeds/import {csv} — authorized CSV import (≤ 500 rows). */
export const POST = route(
  "manager",
  async ({ body, user }) => json(await importCsv(z.string().min(10).max(3000000).parse(body.csv), user!.email)),
  { maxBody: 3500000 },
);
