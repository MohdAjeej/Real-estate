import { route, json } from "@/lib/http";
import { calculate } from "@/lib/mortgage";
import { mortgageInput } from "@/lib/mortgage-schema";
import { db, site } from "@/lib/db";
import { currentParameters } from "@/lib/parameters";
/** POST /api/v1/mortgage/calculate — payment, insurance, interest, term balance and monthly costs. */
export const POST = route("public", async ({ body, q }) => {
  const { rateSource, propertyId, ...x } = mortgageInput.parse(body);
  const { rules, transferRules } = await currentParameters();
  const r = calculate({ ...x, rules, transferRules });
  if (!r.ok) return json({ errors: r.errors }, 422);
  const { rows, ...summary } = r;
  await db.mortgageCalculation.create({
    data: { site, kind: "Payment", rateSource, price: x.price, rate: x.rate, frequency: x.frequency, propertyId, inputs: x, outputs: { payment: r.payment, principal: r.principal, totalInterest: r.totalInterest, termBalance: r.termBalance, insurance: r.insurance.premium } },
  });
  return json({ ...summary, schedule: q.schedule ? rows : undefined, disclaimer: "Estimate only. Not a mortgage approval, offer or financial advice. Assumes the rate stays unchanged for the full amortization." });
});
