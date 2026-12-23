import { route, json } from "@/lib/http";
import { calculate } from "@/lib/mortgage";
import { mortgageInput } from "@/lib/mortgage-schema";
/** POST /api/v1/mortgage/amortization — yearly summary and per-payment schedule (paged with ?page). */
export const POST = route("public", async ({ body, q }) => {
  const { rateSource, propertyId, ...x } = mortgageInput.parse(body);
  void rateSource; void propertyId;
  const r = calculate(x);
  if (!r.ok) return json({ errors: r.errors }, 422);
  const size = 120, page = Math.max(1, Number(q.page) || 1);
  return json({ payment: r.payment, paymentsPerYear: r.paymentsPerYear, years: r.years, page, pages: Math.ceil(r.rows.length / size), rows: r.rows.slice((page - 1) * size, page * size) });
});
