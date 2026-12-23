import { route, json } from "@/lib/http";
import { affordability } from "@/lib/mortgage";
import { db, site } from "@/lib/db";
import { currentParameters } from "@/lib/parameters";
import { z } from "zod";
const m = z.coerce.number().finite().min(0).max(1e9);
/** POST /api/v1/mortgage/affordability — maximum price under GDS/TDS limits and the stress test. */
export const POST = route("public", async ({ body }) => {
  const x = z.object({ income: m, debts: m.default(0), down: m, rate: z.coerce.number().min(0).max(30), amortizationYears: z.coerce.number().min(1).max(40).default(25), propertyTax: m.default(0), heating: m.default(0), condoFees: m.default(0) }).parse(body);
  const r = affordability({ ...x, rules: (await currentParameters()).rules });
  await db.mortgageCalculation.create({ data: { site, kind: "Affordability", rateSource: "Entered", rate: x.rate, inputs: { ...x, income: Math.round(x.income / 10000) * 10000 }, outputs: { maxPrice: r.maxPrice, qualifyingRate: r.qualifyingRate } } });
  return json(r);
});
