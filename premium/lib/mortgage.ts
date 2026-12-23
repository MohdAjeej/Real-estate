/**
 * Canadian mortgage mathematics.
 *
 * Conventions (documented in MORTGAGE_CALCULATION_VERIFICATION.md):
 * - Fixed-rate mortgages: nominal annual rate compounded semi-annually
 *   (Interest Act, s.6 practice). r = (1 + j/2)^(2/ppy) - 1.
 * - Variable-rate mortgages: compounding is lender-specific. Default monthly
 *   compounding r = (1 + j/12)^(12/ppy) - 1; callers may override.
 * - Payment = P·r·(1+r)^n / ((1+r)^n − 1), n = amortization years × ppy.
 *   Zero interest: P / n.
 * - Accelerated bi-weekly = monthly payment / 2 paid 26×/yr.
 *   Accelerated weekly = monthly payment / 4 paid 52×/yr.
 * - "exact" rounding keeps full precision internally and rounds for display,
 *   which reproduces the FCAC calculator. "cent" rounds the payment and each
 *   interest charge to the cent, as many lender statements do.
 * - A calculation assumes the entered rate for the whole amortization. The
 *   rate is only guaranteed (if at all) for the term; outputs say so.
 */
export const frequencies = {
  Monthly: { perYear: 12, accelerated: false },
  "Semi-monthly": { perYear: 24, accelerated: false },
  "Bi-weekly": { perYear: 26, accelerated: false },
  "Accelerated bi-weekly": { perYear: 26, accelerated: true },
  Weekly: { perYear: 52, accelerated: false },
  "Accelerated weekly": { perYear: 52, accelerated: true },
} as const;
export type Frequency = keyof typeof frequencies;
export const frequencyNames = Object.keys(frequencies) as Frequency[];
export type Compounding = "semi-annual" | "monthly";
export type Rounding = "exact" | "cent";
/**
 * "fcac" (default): reproduces the FCAC calculator, which for semi-monthly, bi-weekly
 *   and weekly payments converts the semi-annual rate to an effective monthly
 *   rate and scales it by 12/ppy. Chosen as the site default (2026-12-23) so
 *   figures match the Government of Canada calculator to the cent.
 * "equivalent": periodic rate r = (1 + j/2)^(2/ppy) − 1 for every frequency
 *   (the formula in the project specification). Monthly and accelerated results
 *   are identical under both conventions.
 */
export type Convention = "equivalent" | "fcac";

const cents = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

export function periodicRate(
  annualPercent: number,
  perYear: number,
  compounding: Compounding = "semi-annual",
  convention: Convention = "fcac",
) {
  const j = annualPercent / 100;
  const m = compounding === "semi-annual" ? 2 : 12;
  if (convention === "fcac" && perYear !== 12)
    return (((1 + j / m) ** (m / 12) - 1) * 12) / perYear;
  return (1 + j / m) ** (m / perYear) - 1;
}

export function annuity(principal: number, r: number, n: number) {
  if (n <= 0) throw Error("Amortization must be positive");
  if (r === 0) return principal / n;
  const f = (1 + r) ** n;
  return (principal * r * f) / (f - 1);
}

export function regularPayment(
  principal: number,
  annualPercent: number,
  amortizationYears: number,
  frequency: Frequency = "Monthly",
  compounding: Compounding = "semi-annual",
  convention: Convention = "fcac",
) {
  const f = frequencies[frequency];
  if (f.accelerated) {
    const monthly = annuity(
      principal,
      periodicRate(annualPercent, 12, compounding),
      Math.round(amortizationYears * 12),
    );
    return monthly / (f.perYear === 26 ? 2 : 4);
  }
  return annuity(
    principal,
    periodicRate(annualPercent, f.perYear, compounding, convention),
    Math.round(amortizationYears * f.perYear),
  );
}

export type ScheduleRow = {
  period: number;
  year: number;
  payment: number;
  interest: number;
  principal: number;
  extra: number;
  balance: number;
};

export type Prepayment = {
  amount: number;
  /** "each-payment" adds to every payment, "annual" once a year, "once" a single lump sum */
  frequency: "each-payment" | "annual" | "once";
  /** 1-based payment number at which prepayments start */
  start?: number;
};

export function schedule(opts: {
  principal: number;
  annualPercent: number;
  amortizationYears: number;
  frequency?: Frequency;
  compounding?: Compounding;
  rounding?: Rounding;
  convention?: Convention;
  prepayment?: Prepayment;
}) {
  const frequency = opts.frequency || "Monthly";
  const { perYear } = frequencies[frequency];
  const compounding = opts.compounding || "semi-annual";
  const rounding = opts.rounding || "exact";
  const convention = opts.convention || "fcac";
  const accelerated = frequencies[frequency].accelerated;
  const r = periodicRate(
    opts.annualPercent,
    perYear,
    compounding,
    accelerated ? "equivalent" : convention,
  );
  let payment = regularPayment(
    opts.principal,
    opts.annualPercent,
    opts.amortizationYears,
    frequency,
    compounding,
    convention,
  );
  if (rounding === "cent") payment = cents(payment);
  const rows: ScheduleRow[] = [];
  let balance = opts.principal;
  const pre = opts.prepayment;
  const start = Math.max(1, pre?.start || 1);
  const limit = Math.ceil(opts.amortizationYears * perYear) + perYear * 5;
  for (let period = 1; balance > 0.005 && period <= limit; period++) {
    let interest = balance * r;
    if (rounding === "cent") interest = cents(interest);
    const pay = Math.min(payment, balance + interest);
    let extra = 0;
    if (pre && pre.amount > 0 && period >= start) {
      if (pre.frequency === "each-payment") extra = pre.amount;
      else if (pre.frequency === "annual" && (period - start) % perYear === 0)
        extra = pre.amount;
      else if (pre.frequency === "once" && period === start) extra = pre.amount;
    }
    const due = balance + interest - pay;
    extra = Math.min(extra, Math.max(0, due));
    balance = due - extra;
    if (Math.abs(balance) < 1e-9) balance = 0;
    rows.push({
      period,
      year: Math.ceil(period / perYear),
      payment: pay,
      interest,
      principal: pay - interest,
      extra,
      balance,
    });
    if (pay <= interest && extra === 0 && r > 0)
      throw Error("Payment does not cover interest");
  }
  return { payment, periodicRate: r, perYear, rows };
}

/** CMHC-style premium table, effective-dated and configurable. */
export type InsuranceRules = {
  effective: string;
  source: string;
  sourceUrl: string;
  tiers: [number, number][]; // [max LTV %, premium %]
  nonTraditional95: number;
  amortizationSurcharge: number; // premium points added above 25 years
  maxInsuredPrice: number; // insurance unavailable at or above
  maxAmortization: number;
  maxAmortizationEligible: number; // first-time buyers / new builds
  pstProvinces: Record<string, number>; // provincial sales tax on premium, not financeable
  downPayment: [number, number][]; // [portion cap, minimum %]
  uninsurablePriceMinimum: number; // 20% minimum at or above
  status: string;
};

export const insuranceRules: InsuranceRules = {
  effective: "2024-12-15",
  source: "CMHC mortgage loan insurance cost; FCAC down payment guidance",
  sourceUrl:
    "https://www.cmhc-schl.gc.ca/consumers/home-buying/mortgage-loan-insurance-for-consumers/cmhc-mortgage-loan-insurance-cost",
  tiers: [
    [65, 0.6],
    [75, 1.7],
    [80, 2.4],
    [85, 2.8],
    [90, 3.1],
    [95, 4.0],
  ],
  nonTraditional95: 4.5,
  amortizationSurcharge: 0.2,
  maxInsuredPrice: 1500000,
  maxAmortization: 25,
  maxAmortizationEligible: 30,
  pstProvinces: { ON: 0.08 },
  downPayment: [
    [500000, 5],
    [1500000, 10],
  ],
  uninsurablePriceMinimum: 1500000,
  status:
    "Premium table confirmed against CMHC on 2026-12-23. Price cap, 30-year surcharge and PST treatment require verification with CMHC or the lender.",
};

export function minimumDownPayment(price: number, rules = insuranceRules) {
  if (price >= rules.uninsurablePriceMinimum) return price * 0.2;
  let total = 0,
    last = 0;
  for (const [cap, pct] of rules.downPayment) {
    total += Math.max(0, Math.min(price, cap) - last) * (pct / 100);
    last = cap;
  }
  return total;
}

export function insurancePremium(
  price: number,
  down: number,
  amortizationYears: number,
  opts: { nonTraditional?: boolean; province?: string } = {},
  rules = insuranceRules,
) {
  const loan = price - down;
  const ltv = price > 0 ? (loan / price) * 100 : 0;
  const base = {
    ltv,
    required: ltv > 80,
    available: true,
    rate: 0,
    premium: 0,
    pst: 0,
    note: "",
  };
  if (ltv <= 80)
    return { ...base, note: "Insurance not required at 20% down or more" };
  if (price >= rules.maxInsuredPrice || ltv > 95)
    return {
      ...base,
      available: false,
      note:
        ltv > 95
          ? "Down payment is below the 5% minimum"
          : "Insured mortgages are unavailable at this price; 20% down is required",
    };
  let rate = rules.tiers.find(([max]) => ltv <= max + 1e-9)![1];
  if (opts.nonTraditional && ltv > 90) rate = rules.nonTraditional95;
  if (amortizationYears > 25) rate += rules.amortizationSurcharge;
  const premium = loan * (rate / 100);
  const pst = premium * (rules.pstProvinces[opts.province || "ON"] || 0);
  return {
    ...base,
    rate,
    premium,
    pst,
    note: "Premium is added to the mortgage; provincial sales tax is payable at closing",
  };
}

/** Land transfer tax tiers, effective-dated. */
export type TransferTaxRules = {
  effective: string;
  status: string;
  ontario: { sourceUrl: string; tiers: [number, number][]; firstTimeRefundMax: number };
  toronto: { sourceUrl: string; tiers: [number, number][]; firstTimeRefundMax: number };
};
export const transferTax: TransferTaxRules = {
  effective: "2024-04-01",
  status:
    "Pending Verification: official Ontario and Toronto pages refused automated access on 2026-12-23. Confirm before publication.",
  ontario: {
    sourceUrl: "https://www.ontario.ca/document/land-transfer-tax",
    tiers: [
      [55000, 0.005],
      [250000, 0.01],
      [400000, 0.015],
      [2000000, 0.02],
      [Infinity, 0.025],
    ] as [number, number][],
    firstTimeRefundMax: 4000,
  },
  toronto: {
    sourceUrl:
      "https://www.toronto.ca/services-payments/property-taxes-utilities/municipal-land-transfer-tax-mltt/",
    tiers: [
      [55000, 0.005],
      [250000, 0.01],
      [400000, 0.015],
      [2000000, 0.02],
      [3000000, 0.025],
      [4000000, 0.035],
      [5000000, 0.045],
      [10000000, 0.055],
      [20000000, 0.065],
      [Infinity, 0.075],
    ] as [number, number][],
    firstTimeRefundMax: 4475,
  },
};

export function marginal(price: number, tiers: [number, number][]) {
  let total = 0,
    last = 0;
  for (const [cap, rate] of tiers) {
    total += Math.max(0, Math.min(price, cap) - last) * rate;
    last = cap;
  }
  return total;
}

export function landTransferTax(
  price: number,
  toronto: boolean,
  firstTime = false,
  t: TransferTaxRules = transferTax,
) {
  const ontario = marginal(price, t.ontario.tiers);
  const city = toronto ? marginal(price, t.toronto.tiers) : 0;
  const ontarioRebate = firstTime
    ? Math.min(ontario, t.ontario.firstTimeRefundMax)
    : 0;
  const cityRebate =
    firstTime && toronto
      ? Math.min(city, t.toronto.firstTimeRefundMax)
      : 0;
  return {
    ontario,
    toronto: city,
    ontarioRebate,
    torontoRebate: cityRebate,
    total: ontario + city - ontarioRebate - cityRebate,
  };
}

export type MortgageInput = {
  price: number;
  down: number;
  rate: number;
  rateType?: "Fixed" | "Variable";
  compounding?: Compounding;
  termYears: number;
  amortizationYears: number;
  frequency?: Frequency;
  propertyTax?: number; // annual
  homeInsurance?: number; // monthly
  condoFees?: number; // monthly
  heating?: number; // monthly
  prepayment?: Prepayment;
  nonTraditional?: boolean;
  firstTime?: boolean;
  toronto?: boolean;
  rounding?: Rounding;
  convention?: Convention;
  insuranceOverride?: number | null;
  /** Date-versioned parameters (defaults: the constants above). */
  rules?: InsuranceRules;
  transferRules?: TransferTaxRules;
};

export function validate(x: MortgageInput) {
  const errors: string[] = [];
  const num = (v: unknown) => typeof v === "number" && Number.isFinite(v);
  if (!num(x.price) || x.price <= 0) errors.push("Enter a purchase price");
  if (!num(x.down) || x.down < 0) errors.push("Enter a down payment");
  if (x.down >= x.price) errors.push("Down payment must be below the price");
  if (!num(x.rate) || x.rate < 0 || x.rate > 30)
    errors.push("Interest rate must be between 0% and 30%");
  if (!num(x.amortizationYears) || x.amortizationYears < 1 || x.amortizationYears > 40)
    errors.push("Amortization must be 1–40 years");
  if (!num(x.termYears) || x.termYears < 0.5 || x.termYears > 10)
    errors.push("Term must be 0.5–10 years");
  if (x.termYears > x.amortizationYears)
    errors.push("Term cannot exceed the amortization");
  if (num(x.price) && num(x.down) && x.down < minimumDownPayment(x.price) - 0.005)
    errors.push(
      "Minimum down payment for this price is " +
        Math.ceil(minimumDownPayment(x.price)).toLocaleString("en-CA", {
          style: "currency",
          currency: "CAD",
        }),
    );
  return errors;
}

export function calculate(x: MortgageInput) {
  const errors = validate(x);
  if (errors.length) return { ok: false as const, errors };
  const frequency = x.frequency || "Monthly";
  const compounding =
    x.compounding || (x.rateType === "Variable" ? "monthly" : "semi-annual");
  const rules = x.rules || insuranceRules;
  const ins = insurancePremium(x.price, x.down, x.amortizationYears, {
    nonTraditional: x.nonTraditional,
  }, rules);
  if (!ins.available)
    return { ok: false as const, errors: [ins.note] };
  const premium =
    x.insuranceOverride != null && x.insuranceOverride >= 0
      ? x.insuranceOverride
      : ins.premium;
  const principal = x.price - x.down + premium;
  const full = schedule({
    principal,
    annualPercent: x.rate,
    amortizationYears: x.amortizationYears,
    frequency,
    compounding,
    rounding: x.rounding,
    convention: x.convention,
    prepayment: x.prepayment,
  });
  const base = x.prepayment?.amount
    ? schedule({
        principal,
        annualPercent: x.rate,
        amortizationYears: x.amortizationYears,
        frequency,
        compounding,
        rounding: x.rounding,
        convention: x.convention,
      })
    : full;
  const termPeriods = Math.round(x.termYears * full.perYear);
  const termRows = full.rows.slice(0, termPeriods);
  const sum = (rows: ScheduleRow[], k: keyof ScheduleRow) =>
    rows.reduce((a, r) => a + (r[k] as number), 0);
  const totalInterest = sum(full.rows, "interest");
  const monthlyFactor = full.perYear / 12;
  const monthlyMortgage = full.payment * monthlyFactor;
  const tax = (x.propertyTax || 0) / 12;
  const housing =
    monthlyMortgage + tax + (x.homeInsurance || 0) + (x.condoFees || 0) + (x.heating || 0);
  const years: { year: number; interest: number; principal: number; balance: number }[] = [];
  for (const r of full.rows) {
    const y = years[r.year - 1] || (years[r.year - 1] = { year: r.year, interest: 0, principal: 0, balance: 0 });
    y.interest += r.interest;
    y.principal += r.principal + r.extra;
    y.balance = r.balance;
  }
  return {
    ok: true as const,
    errors: [] as string[],
    frequency,
    compounding,
    periodicRate: full.periodicRate,
    paymentsPerYear: full.perYear,
    payment: full.payment,
    downPayment: x.down,
    downPercent: (x.down / x.price) * 100,
    minimumDown: minimumDownPayment(x.price, rules),
    insurance: { ...ins, premium, overridden: premium !== ins.premium },
    principal,
    totalInterest,
    totalCost: principal + totalInterest,
    termInterest: sum(termRows, "interest"),
    termPrincipal: sum(termRows, "principal") + sum(termRows, "extra"),
    termBalance: termRows.length ? termRows[termRows.length - 1].balance : principal,
    payoffYears: full.rows.length / full.perYear,
    interestSaved: x.prepayment?.amount ? sum(base.rows, "interest") - totalInterest : 0,
    monthly: {
      mortgage: monthlyMortgage,
      propertyTax: tax,
      homeInsurance: x.homeInsurance || 0,
      condoFees: x.condoFees || 0,
      heating: x.heating || 0,
      total: housing,
    },
    transferTax: landTransferTax(x.price, !!x.toronto, !!x.firstTime, x.transferRules),
    parameters: { insurance: rules.effective, transferTax: (x.transferRules || transferTax).effective },
    years,
    rows: full.rows,
  };
}

/** Maximum purchase price using GDS/TDS ratios and the stress test. */
export function affordability(x: {
  income: number; // gross annual household
  debts: number; // monthly debt payments
  down: number;
  rate: number; // contract rate %
  amortizationYears: number;
  propertyTax: number; // annual
  heating: number; // monthly
  condoFees: number; // monthly
  gds?: number;
  tds?: number;
  stressBuffer?: number; // percentage points
  stressFloor?: number;
  rules?: InsuranceRules;
}) {
  const gds = x.gds ?? 39,
    tds = x.tds ?? 44;
  const qualifying = Math.max(x.rate + (x.stressBuffer ?? 2), x.stressFloor ?? 5.25);
  const monthlyIncome = x.income / 12;
  const housingCosts = x.propertyTax / 12 + x.heating + x.condoFees * 0.5;
  const maxPayment = Math.max(
    0,
    Math.min(monthlyIncome * (gds / 100) - housingCosts, monthlyIncome * (tds / 100) - housingCosts - x.debts),
  );
  const r = periodicRate(qualifying, 12);
  const n = x.amortizationYears * 12;
  const maxLoan = r ? (maxPayment * (1 - (1 + r) ** -n)) / r : maxPayment * n;
  // Find the highest price where the down payment meets the minimum and the
  // insured loan (including premium) fits within maxLoan.
  let lo = 0,
    hi = x.down + maxLoan * 1.2 + 1;
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2;
    const ins = insurancePremium(mid, x.down, x.amortizationYears, {}, x.rules);
    const fits =
      x.down >= minimumDownPayment(mid, x.rules) - 0.005 &&
      ins.available &&
      mid - x.down + ins.premium <= maxLoan;
    if (fits) lo = mid;
    else hi = mid;
  }
  return {
    qualifyingRate: qualifying,
    gds,
    tds,
    maxPayment,
    maxLoan,
    maxPrice: Math.floor(lo),
    note: "Estimate using the minimum qualifying rate and standard GDS/TDS limits. Lenders set their own criteria.",
  };
}

export function closingCosts(x: {
  price: number;
  down: number;
  amortizationYears: number;
  toronto: boolean;
  firstTime: boolean;
  legal?: number;
  inspection?: number;
  titleInsurance?: number;
  adjustments?: number;
  moving?: number;
  rules?: InsuranceRules;
  transferRules?: TransferTaxRules;
}) {
  const ltt = landTransferTax(x.price, x.toronto, x.firstTime, x.transferRules);
  const ins = insurancePremium(x.price, x.down, x.amortizationYears, {}, x.rules);
  const items = {
    "Ontario land transfer tax": ltt.ontario,
    "Ontario first-time buyer refund": -ltt.ontarioRebate,
    "Toronto municipal land transfer tax": ltt.toronto,
    "Toronto first-time buyer rebate": -ltt.torontoRebate,
    "PST on mortgage insurance": ins.pst,
    "Legal fees and disbursements": x.legal ?? 2000,
    "Home inspection": x.inspection ?? 500,
    "Title insurance": x.titleInsurance ?? 400,
    "Property tax and utility adjustments": x.adjustments ?? 0,
    Moving: x.moving ?? 0,
  };
  return {
    items,
    total: Object.values(items).reduce((a, b) => a + b, 0),
    cashNeeded: x.down + Object.values(items).reduce((a, b) => a + b, 0),
  };
}
