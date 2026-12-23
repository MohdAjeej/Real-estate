/**
 * Outputs captured from the Financial Consumer Agency of Canada mortgage
 * calculator (https://itools-ioutils.fcac-acfc.gc.ca/MC-CH/MCCalc-CHCalc-eng.aspx?lang=eng)
 * on 2026-12-23, 5-year term. Mortgage amount = price − down payment
 * (+ CMHC premium for S5). FCAC rejects a 0.00% rate, so S6 has no official value.
 */
export type FcacCase = {
  id: string;
  label: string;
  principal: number;
  rate: number;
  years: number;
  frequency:
    | "Monthly"
    | "Semi-monthly"
    | "Bi-weekly"
    | "Accelerated bi-weekly"
    | "Weekly"
    | "Accelerated weekly";
  prepayment?: { amount: number; frequency: "each-payment" | "annual" | "once"; start: number };
  fcac: {
    payment: number;
    regularPayments: number;
    finalPayment?: number;
    interestAmortization: number;
    termPrincipal: number;
    termInterest: number;
    termBalance: number;
  };
};

export const fcacCases: FcacCase[] = [
  { id: "S1", label: "$500,000 · 20% down · 5.00% · 25 yr", principal: 400000, rate: 5, years: 25, frequency: "Monthly",
    fcac: { payment: 2326.42, regularPayments: 300, interestAmortization: 297925.98, termPrincipal: 45969.97, termInterest: 93615.23, termBalance: 354030.03 } },
  { id: "S2", label: "$750,000 · 20% down · 4.50% · 25 yr", principal: 600000, rate: 4.5, years: 25, frequency: "Monthly",
    fcac: { payment: 3320.84, regularPayments: 300, interestAmortization: 396251.32, termPrincipal: 73221.67, termInterest: 126028.59, termBalance: 526778.33 } },
  { id: "S3", label: "$900,000 · 20% down · 5.25% · 30 yr", principal: 720000, rate: 5.25, years: 30, frequency: "Monthly",
    fcac: { payment: 3950.7, regularPayments: 360, interestAmortization: 702251.99, termPrincipal: 57039.69, termInterest: 180002.31, termBalance: 662960.31 } },
  { id: "S4", label: "$1,200,000 · 20% down · 4.75% · 25 yr", principal: 960000, rate: 4.75, years: 25, frequency: "Monthly",
    fcac: { payment: 5447.57, regularPayments: 300, interestAmortization: 674272.08, termPrincipal: 113703.8, termInterest: 213150.63, termBalance: 846296.2 } },
  { id: "S5", label: "$600,000 · 10% down · 5.00% · 25 yr · CMHC 3.10% premium financed", principal: 556740, rate: 5, years: 25, frequency: "Monthly",
    fcac: { payment: 3238.03, regularPayments: 300, interestAmortization: 414668.28, termPrincipal: 63983.31, termInterest: 130298.35, termBalance: 492756.69 } },
  { id: "F-SM", label: "S1 · semi-monthly", principal: 400000, rate: 5, years: 25, frequency: "Semi-monthly",
    fcac: { payment: 1162.6, regularPayments: 600, interestAmortization: 297562.63, termPrincipal: 45940.99, termInterest: 93571.52, termBalance: 354059.01 } },
  { id: "F-BW", label: "S1 · bi-weekly", principal: 400000, rate: 5, years: 25, frequency: "Bi-weekly",
    fcac: { payment: 1073.13, regularPayments: 650, interestAmortization: 297534.68, termPrincipal: 45938.77, termInterest: 93568.16, termBalance: 354061.23 } },
  { id: "F-ABW", label: "S1 · accelerated bi-weekly", principal: 400000, rate: 5, years: 25, frequency: "Accelerated bi-weekly",
    fcac: { payment: 1163.21, regularPayments: 558, finalPayment: 507.38, interestAmortization: 249578.54, termPrincipal: 59326.81, termInterest: 91890.48, termBalance: 340673.19 } },
  { id: "F-W", label: "S1 · weekly", principal: 400000, rate: 5, years: 25, frequency: "Weekly",
    fcac: { payment: 536.44, regularPayments: 1300, interestAmortization: 297366.92, termPrincipal: 45925.36, termInterest: 93548.01, termBalance: 354074.64 } },
  { id: "F-AW", label: "S1 · accelerated weekly", principal: 400000, rate: 5, years: 25, frequency: "Accelerated weekly",
    fcac: { payment: 581.6, regularPayments: 1115, finalPayment: 538.62, interestAmortization: 249028.17, termPrincipal: 59408.23, termInterest: 91809.07, termBalance: 340591.77 } },
  { id: "P-Y", label: "S1 · $10,000 prepayment each year from payment 1", principal: 400000, rate: 5, years: 25, frequency: "Monthly",
    prepayment: { amount: 10000, frequency: "annual", start: 1 },
    fcac: { payment: 2326.42, regularPayments: 176, finalPayment: 2281.94, interestAmortization: 161731.85, termPrincipal: 103906.36, termInterest: 85678.84, termBalance: 296093.64 } },
  { id: "P-R", label: "S1 · $100 extra with every payment", principal: 400000, rate: 5, years: 25, frequency: "Monthly",
    prepayment: { amount: 100, frequency: "each-payment", start: 1 },
    fcac: { payment: 2426.42, regularPayments: 276, finalPayment: 1807.58, interestAmortization: 271499.48, termPrincipal: 52761.69, termInterest: 92823.51, termBalance: 347238.31 } },
  { id: "P-1", label: "S1 · one-time $25,000 at payment 13", principal: 400000, rate: 5, years: 25, frequency: "Monthly",
    prepayment: { amount: 25000, frequency: "once", start: 13 },
    fcac: { payment: 2326.42, regularPayments: 267, finalPayment: 541.07, interestAmortization: 246695.19, termPrincipal: 76304.95, termInterest: 88280.25, termBalance: 323695.05 } },
];
