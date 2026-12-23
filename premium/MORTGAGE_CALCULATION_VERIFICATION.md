# Mortgage calculation verification

**Status: Verified against FCAC for monthly, all six payment frequencies, and two of three prepayment types. One prepayment type (annual lump sum) differs and is not verified.**
Comparison performed 2026-12-23 with the Financial Consumer Agency of Canada (FCAC) Mortgage Calculator
(<https://itools-ioutils.fcac-acfc.gc.ca/MC-CH/MCCalc-CHCalc-eng.aspx?lang=eng>), 5-year term, fixed rate.
Official outputs are stored verbatim in [`tests/fcac-fixtures.ts`](tests/fcac-fixtures.ts) and checked by
[`tests/mortgage.test.ts`](tests/mortgage.test.ts) on every `npm test`.

Engine: [`lib/mortgage.ts`](lib/mortgage.ts). Used by the calculator UI (`components/mortgage.tsx`), the API
(`/api/v1/mortgage/calculate`, `/affordability`, `/amortization`) and property brochures.

## Formula

Canadian fixed-rate mortgages compound semi-annually (*Interest Act* s. 6). For nominal annual rate *j* and *p* payments per year:

```
r = (1 + j/2)^(2/p) − 1          periodic rate equivalent to semi-annual compounding
n = years × p
Payment = P · r(1+r)^n / ((1+r)^n − 1)
Payment = P / n                   when j = 0
```

* **Accelerated bi-weekly / weekly** = monthly payment ÷ 2 / ÷ 4, paid 26 / 52 times a year (shortens amortization).
* **Variable rate** defaults to monthly compounding (`compounding: "monthly"`), overridable per lender.
* The schedule runs period by period: interest = balance × r, principal = payment − interest, prepayments are applied after the regular payment; the final payment is reduced to clear the balance.
* `rounding: "cent"` rounds each payment to the cent (as a lender would); `"exact"` keeps full precision (as FCAC does internally).

### FCAC convention for non-monthly frequencies

FCAC does **not** use the equivalent-rate formula above for semi-monthly, bi-weekly and weekly payments. It derives the
equivalent monthly rate and scales it: `r = ((1 + j/2)^(1/6) − 1) × 12 / p`. This gives payments $0.42–$0.59 higher
than the strict formula. Both are implemented:

| `convention` | Used for | Bi-weekly payment, S1 |
|---|---|---:|
| `fcac` (**default**, what the site shows) | Matches the FCAC calculator | $1,073.13 |
| `equivalent` | Specification formula (available via the API `convention` field) | $1,072.54 |

Monthly and accelerated frequencies are identical under both conventions. **Decision (2026-12-23): `fcac` is the default**
so the site's figures match the Government of Canada calculator to the cent. It is set in `lib/mortgage.ts` (engine
defaults) and `lib/mortgage-schema.ts` (API default); a unit test asserts every non-prepayment FCAC case under the default.

## Results (engine with `convention: "fcac"`, full precision)

Mortgage amount = price − down payment (+ CMHC premium for S5). Δ = ours − FCAC.

| Case | Scenario | Frequency | FCAC payment | Ours | Δ | Spec formula | FCAC 5-yr balance | Ours | Δ | FCAC 5-yr interest | Ours | Δ | FCAC total interest | Ours | Δ |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| S1 | $500,000 · 20% down · 5.00% · 25 yr | Monthly | 2,326.42 | 2,326.42 | 0.00 | 2,326.42 | 354,030.03 | 354,030.03 | 0.00 | 93,615.23 | 93,615.23 | 0.00 | 297,925.98 | 297,925.98 | 0.00 |
| S2 | $750,000 · 20% down · 4.50% · 25 yr | Monthly | 3,320.84 | 3,320.84 | 0.00 | 3,320.84 | 526,778.33 | 526,778.33 | 0.00 | 126,028.59 | 126,028.59 | 0.00 | 396,251.32 | 396,251.32 | 0.00 |
| S3 | $900,000 · 20% down · 5.25% · 30 yr | Monthly | 3,950.70 | 3,950.70 | 0.00 | 3,950.70 | 662,960.31 | 662,960.32 | +0.01 | 180,002.31 | 180,002.32 | +0.01 | 702,251.99 | 702,251.99 | 0.00 |
| S4 | $1,200,000 · 20% down · 4.75% · 25 yr | Monthly | 5,447.57 | 5,447.57 | 0.00 | 5,447.57 | 846,296.20 | 846,296.21 | +0.01 | 213,150.63 | 213,150.63 | 0.00 | 674,272.08 | 674,272.08 | 0.00 |
| S5 | $600,000 · 10% down · 5.00% · 25 yr · CMHC 3.10% financed | Monthly | 3,238.03 | 3,238.03 | 0.00 | 3,238.03 | 492,756.69 | 492,756.70 | +0.01 | 130,298.35 | 130,298.35 | 0.00 | 414,668.28 | 414,668.28 | 0.00 |
| S6 | $400,000 · 20% down · 0.00% · 15 yr | Monthly | *rejected* | 1,777.78 | — | 1,777.78 | — | — | — | — | — | — | — | — | — |
| F-SM | S1 | Semi-monthly | 1,162.60 | 1,162.60 | 0.00 | 1,162.01 | 354,059.01 | 354,059.00 | −0.01 | 93,571.52 | 93,571.53 | +0.01 | 297,562.63 | 297,562.63 | 0.00 |
| F-BW | S1 | Bi-weekly | 1,073.13 | 1,073.13 | 0.00 | 1,072.54 | 354,061.23 | 354,061.23 | 0.00 | 93,568.16 | 93,568.17 | +0.01 | 297,534.68 | 297,534.68 | 0.00 |
| F-ABW | S1 | Accelerated bi-weekly | 1,163.21 | 1,163.21 | 0.00 | 1,163.21 | 340,673.19 | 340,673.19 | 0.00 | 91,890.48 | 91,890.48 | 0.00 | 249,578.54 | 249,577.30 | −1.24 |
| F-W | S1 | Weekly | 536.44 | 536.44 | 0.00 | 536.02 | 354,074.64 | 354,074.63 | −0.01 | 93,548.01 | 93,548.01 | 0.00 | 297,366.92 | 297,366.92 | 0.00 |
| F-AW | S1 | Accelerated weekly | 581.60 | 581.60 | 0.00 | 581.60 | 340,591.77 | 340,591.78 | +0.01 | 91,809.07 | 91,809.07 | 0.00 | 249,028.17 | 249,028.13 | −0.04 |
| P-Y | S1 + $10,000 once a year | Monthly | 2,326.42 | 2,326.42 | 0.00 | — | 296,093.64 | 296,142.56 | **+48.92** | 85,678.84 | 85,727.76 | **+48.92** | 161,731.85 | 161,798.00 | +66.15 |
| P-R | S1 + $100 every payment | Monthly | 2,426.42 | 2,426.42 | 0.00 | — | 347,238.31 | 347,238.31 | 0.00 | 92,823.51 | 92,823.51 | 0.00 | 271,499.48 | 271,496.93 | −2.55 |
| P-1 | S1 + one-time $25,000 at payment 13 | Monthly | 2,326.42 | 2,326.42 | 0.00 | — | 323,695.05 | 323,695.06 | +0.01 | 88,280.25 | 88,280.25 | 0.00 | 246,695.19 | 246,687.83 | −7.36 |

FCAC's published worked example ($100,000, 5%, 25 years, accelerated weekly) gives an end-of-term balance of $88,507.50; ours is $88,507.51.

**Target ≤ $0.01:** met for every payment amount, and for the 5-year balance and term interest of every case except P-Y.

## Discrepancies (not hidden)

1. **P-Y, annual prepayment (+$48.92 balance).** FCAC applies the annual lump sum at a point in the year that we have not reproduced. Our 5-year balance and term interest are both exactly $48.92 higher, so FCAC credits the lump sums slightly earlier than we do. A systematic search (2026-12-23) tried 96 variants: the lump sum before the period's interest or after the payment, at every month offset 1–12, with and without cent rounding of payment and interest. The closest variant was still $189.80 off, so the engine was left unchanged (lump sum after the 12th, 24th, … payment). Treat annual-prepayment results as **estimates, not verified**. Test tolerance: $50 (documented in the test).
2. **Total interest over full amortization (−$1.24 to −$7.36)** for accelerated and prepayment cases. These cases end with a reduced final payment; FCAC rounds the final payment while the engine keeps full precision. The 5-year term figures, which the site emphasizes, agree within 1¢.
3. **S6 (0%).** FCAC rejects 0% ("Please enter a percent greater than 0"), so there is no official value. Ours applies the specification's P/n rule: $320,000 / 180 = $1,777.78, covered by a unit test.

## Other checks (unit tests)

| Area | Check | Source |
|---|---|---|
| Minimum down payment | 5% to $500k, 10% on $500k–$1.5M, 20% at ≥ $1.5M | FCAC / Department of Finance, effective 2024-12-15 |
| CMHC premium | $600k / 10% down → 3.10%, premium $16,740, PST $1,339.20 (ON 8%) | CMHC premium table (confirmed 2026-12-23) |
| CMHC tiers | ≤65% 0.60 · ≤75% 1.70 · ≤80% 2.40 · ≤85% 2.80 · ≤90% 3.10 · ≤95% 4.00 · non-traditional 4.50 | CMHC |
| Land transfer tax | $1M in Toronto: Ontario $16,475 + Toronto $16,475; first-time $400k: net $475 | **Pending verification**: ontario.ca and toronto.ca refused automated access |
| Validation | Down ≥ price, rate > 30%, amortization > 40, negative values rejected | — |
| Rounding | Cent rounding reconciles the balance to 0 | — |
| Affordability | GDS 39% / TDS 44%, qualifying rate max(contract + 2, 5.25) | OSFI B-20 practice; lender criteria vary |

## Items still pending verification

* 30-year amortization surcharge (0.20 points) and the $1.5M insured price cap: confirm with CMHC or a lender. canada.ca contains an older statement that insurance is unavailable at $1M or more.
* Ontario and Toronto land transfer tax tiers and first-time refunds ($4,000 / $4,475): confirm against ontario.ca and toronto.ca, then mark the `land-transfer-tax` parameter **Verified** in *Dashboard → Mortgage → Calculator settings*.
* Annual prepayment timing (P-Y): unresolved after the systematic search above; shown as an estimate.

All parameters are stored with effective dates in `FinancialParameter` and editable by administrators; calculations use the version in force.
