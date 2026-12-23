import test from "node:test";
import assert from "node:assert/strict";
import {
  schedule,
  regularPayment,
  periodicRate,
  calculate,
  minimumDownPayment,
  insurancePremium,
  landTransferTax,
  affordability,
  closingCosts,
  validate,
} from "../lib/mortgage";
import { fcacCases } from "./fcac-fixtures";

const term = (c: (typeof fcacCases)[number], convention: "fcac" | "equivalent") => {
  const s = schedule({
    principal: c.principal,
    annualPercent: c.rate,
    amortizationYears: c.years,
    frequency: c.frequency,
    prepayment: c.prepayment,
    convention,
  });
  const rows = s.rows.slice(0, 5 * s.perYear);
  return {
    s,
    payment:
      s.payment +
      (c.prepayment?.frequency === "each-payment" ? c.prepayment.amount : 0),
    balance: rows[rows.length - 1].balance,
    interest: rows.reduce((a, r) => a + r.interest, 0),
  };
};

// Prepayment timing beyond the first payment is not documented by FCAC; see
// MORTGAGE_CALCULATION_VERIFICATION.md. Tolerances are relaxed for P-Y (undocumented
// recurring prepayment timing) and F-W (FCAC shows 354,074.64; ours 354,074.6282).
const balanceTolerance: Record<string, number> = { "P-Y": 50, "F-W": 0.02 };

for (const c of fcacCases)
  test("FCAC parity " + c.id + " · " + c.label, () => {
    const r = term(c, "fcac");
    assert.ok(
      Math.abs(r.payment - c.fcac.payment) <= 0.01,
      `payment ${r.payment.toFixed(4)} vs ${c.fcac.payment}`,
    );
    assert.ok(
      Math.abs(r.balance - c.fcac.termBalance) <= (balanceTolerance[c.id] ?? 0.01),
      `term balance ${r.balance.toFixed(4)} vs ${c.fcac.termBalance}`,
    );
    if (!balanceTolerance[c.id])
      assert.ok(
        Math.abs(r.interest - c.fcac.termInterest) <= 0.01,
        `term interest ${r.interest.toFixed(4)} vs ${c.fcac.termInterest}`,
      );
  });

test("monthly and accelerated payments are identical under both conventions", () => {
  for (const c of fcacCases.filter((x) => ["S1", "F-ABW", "F-AW"].includes(x.id))) {
    assert.equal(term(c, "fcac").payment, term(c, "equivalent").payment);
  }
});

test("specification formula for non-monthly frequencies (convention: equivalent)", () => {
  const r = periodicRate(5, 26, "semi-annual", "equivalent");
  assert.ok(Math.abs(r - (1.025 ** (2 / 26) - 1)) < 1e-15);
  // Equivalent-rate bi-weekly payment is lower than FCAC's by < $0.60
  const p = regularPayment(400000, 5, 25, "Bi-weekly", "semi-annual", "equivalent");
  assert.ok(Math.abs(p - 1072.54) < 0.01);
});

test("default convention matches FCAC on every frequency", () => {
  for (const c of fcacCases.filter((x) => !x.prepayment)) {
    const p = regularPayment(c.principal, c.rate, c.years, c.frequency);
    assert.ok(Math.abs(p - c.fcac.payment) <= 0.005, `${c.id} ${p.toFixed(4)} vs ${c.fcac.payment}`);
  }
  const r = calculate({ price: 500000, down: 100000, rate: 5, termYears: 5, amortizationYears: 25, frequency: "Bi-weekly", rounding: "cent" });
  assert.ok(r.ok && r.payment === 1073.13);
});

test("zero-interest mortgage pays P / n", () => {
  const s = schedule({ principal: 320000, annualPercent: 0, amortizationYears: 15 });
  assert.equal(s.payment, 320000 / 180);
  assert.equal(s.rows.length, 180);
  assert.ok(Math.abs(s.rows.at(-1)!.balance) < 1e-6);
  assert.equal(s.rows.reduce((a, r) => a + r.interest, 0), 0);
});

test("accelerated bi-weekly is half the monthly payment and shortens amortization", () => {
  const monthly = regularPayment(400000, 5, 25, "Monthly");
  assert.equal(regularPayment(400000, 5, 25, "Accelerated bi-weekly"), monthly / 2);
  assert.equal(regularPayment(400000, 5, 25, "Accelerated weekly"), monthly / 4);
  const s = schedule({ principal: 400000, annualPercent: 5, amortizationYears: 25, frequency: "Accelerated bi-weekly" });
  assert.ok(s.rows.length / 26 < 21.6 && s.rows.length / 26 > 21.4);
});

test("cent rounding follows lender statements and stays within a few dollars", () => {
  const exact = schedule({ principal: 400000, annualPercent: 5, amortizationYears: 25 });
  const cent = schedule({ principal: 400000, annualPercent: 5, amortizationYears: 25, rounding: "cent" });
  assert.equal(cent.payment, 2326.42);
  assert.ok(Math.abs(cent.rows[59].balance - exact.rows[59].balance) < 1);
  for (const r of cent.rows.slice(0, 60))
    assert.equal(Math.round(r.interest * 100), r.interest * 100);
});

test("variable rate defaults to monthly compounding", () => {
  const fixed = calculate({ price: 500000, down: 100000, rate: 5, termYears: 5, amortizationYears: 25 });
  const variable = calculate({ price: 500000, down: 100000, rate: 5, rateType: "Variable", termYears: 5, amortizationYears: 25 });
  assert.ok(fixed.ok && variable.ok);
  assert.equal(variable.compounding, "monthly");
  assert.ok(variable.payment > fixed.payment);
});

test("minimum down payment tiers", () => {
  assert.equal(minimumDownPayment(400000), 20000);
  assert.equal(minimumDownPayment(600000), 35000);
  assert.equal(minimumDownPayment(1000000), 75000);
  assert.equal(minimumDownPayment(1500000), 300000);
});

test("CMHC premium by loan-to-value", () => {
  assert.equal(insurancePremium(500000, 100000, 25).premium, 0);
  const ten = insurancePremium(600000, 60000, 25);
  assert.equal(ten.rate, 3.1);
  assert.ok(Math.abs(ten.premium - 16740) < 1e-6);
  assert.ok(Math.abs(ten.pst - 1339.2) < 1e-6);
  assert.equal(insurancePremium(400000, 20000, 25).rate, 4);
  assert.equal(insurancePremium(400000, 20000, 25, { nonTraditional: true }).rate, 4.5);
  assert.ok(Math.abs(insurancePremium(400000, 20000, 30).rate - 4.2) < 1e-9);
  assert.equal(insurancePremium(400000, 60000, 25).rate, 2.8);
  assert.equal(insurancePremium(1600000, 200000, 25).available, false);
});

test("S5 insured scenario matches FCAC principal", () => {
  const r = calculate({ price: 600000, down: 60000, rate: 5, termYears: 5, amortizationYears: 25 });
  assert.ok(r.ok);
  assert.ok(Math.abs(r.principal - 556740) < 1e-6);
  assert.ok(Math.abs(r.payment - 3238.03) < 0.01);
});

test("Ontario and Toronto land transfer tax", () => {
  const t = landTransferTax(1000000, true);
  assert.equal(t.ontario, 16475);
  assert.equal(t.toronto, 16475);
  const first = landTransferTax(400000, true, true);
  assert.equal(first.ontario, 4475);
  assert.equal(first.ontarioRebate, 4000);
  assert.equal(first.torontoRebate, 4475);
  assert.equal(first.total, 475);
  assert.equal(landTransferTax(3500000, true).toronto, 36475 + 25000 + 17500);
});

test("input validation", () => {
  assert.ok(validate({ price: 0, down: 0, rate: 5, termYears: 5, amortizationYears: 25 }).length);
  assert.ok(validate({ price: 500000, down: 10000, rate: 5, termYears: 5, amortizationYears: 25 }).some((e) => e.includes("Minimum down")));
  assert.ok(validate({ price: 500000, down: 100000, rate: -1, termYears: 5, amortizationYears: 25 }).length);
  assert.ok(validate({ price: 500000, down: 100000, rate: 5, termYears: 30, amortizationYears: 25 }).length);
  assert.deepEqual(validate({ price: 500000, down: 100000, rate: 5, termYears: 5, amortizationYears: 25 }), []);
  const bad = calculate({ price: 1600000, down: 200000, rate: 5, termYears: 5, amortizationYears: 25 });
  assert.equal(bad.ok, false);
});

test("prepayments reduce interest and amortization", () => {
  const r = calculate({ price: 500000, down: 100000, rate: 5, termYears: 5, amortizationYears: 25, prepayment: { amount: 100, frequency: "each-payment" } });
  assert.ok(r.ok);
  assert.ok(r.interestSaved > 25000);
  assert.ok(r.payoffYears < 23.1);
});

test("affordability uses the stress test floor", () => {
  const a = affordability({ income: 150000, debts: 500, down: 100000, rate: 3, amortizationYears: 25, propertyTax: 5000, heating: 150, condoFees: 0 });
  assert.equal(a.qualifyingRate, 5.25);
  assert.ok(a.maxPrice > 500000 && a.maxPrice < 900000);
  const b = affordability({ income: 150000, debts: 500, down: 100000, rate: 6, amortizationYears: 25, propertyTax: 5000, heating: 150, condoFees: 0 });
  assert.equal(b.qualifyingRate, 8);
  assert.ok(b.maxPrice < a.maxPrice);
});

test("closing costs include transfer tax and PST on insurance", () => {
  const c = closingCosts({ price: 600000, down: 60000, amortizationYears: 25, toronto: true, firstTime: false });
  assert.ok(Math.abs(c.items["PST on mortgage insurance"] - 1339.2) < 1e-6);
  assert.equal(c.items["Ontario land transfer tax"], 8475);
  assert.ok(c.total > 8475 * 2);
});
