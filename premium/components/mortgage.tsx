"use client";
import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer, Legend } from "recharts";
import { calculate, affordability, closingCosts, frequencyNames, regularPayment, type Frequency, type Prepayment } from "@/lib/mortgage";
import { money } from "@/lib/data";
import { fromClient } from "@/lib/parameters-client";
import { request } from "./site";

/** Chart palette validated with the dataviz validator (light surface): principal, interest. */
const PRINCIPAL = "#3b6ea5",
  INTEREST = "#a8772a";
const cents = (n: number) => "$" + n.toLocaleString("en-CA", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

type Rate = { key: string; label: string; termYears: number | null; rate: number; observedOn: string; fetchedAt: string; source: string; sourceUrl: string; manual: boolean; seriesId: string };

/** Bank of Canada posted-rate panel shown above the calculators. */
export function RatePanel({ onPick }: { onPick?: (r: Rate) => void }) {
  const { data, isLoading, error } = useQuery({ queryKey: ["rates"], queryFn: () => request("mortgage/rates"), staleTime: 3600000 });
  if (isLoading) return <div className="panel rate-panel">Loading reference rates…</div>;
  if (error || !data?.rates?.length)
    return <div className="panel rate-panel">Reference rates are temporarily unavailable. Enter your lender&apos;s rate below.</div>;
  const rates: Rate[] = data.rates;
  const last = rates.reduce((a, r) => (r.fetchedAt > a ? r.fetchedAt : a), "");
  return (
    <div className="panel rate-panel">
      <div className="between">
        <b>Posted reference rates</b>
        <small>
          Source:{" "}
          <a className="underline" href={data.sourcePage} target="_blank" rel="noopener">
            Bank of Canada ↗
          </a>{" "}
          · last synced {new Date(last).toLocaleString("en-CA", { dateStyle: "medium", timeStyle: "short" })}
        </small>
      </div>
      <div className="rate-grid">
        {rates.map((r) => (
          <button key={r.key} type="button" onClick={() => onPick?.(r)} disabled={!onPick || r.key === "prime"} title={r.key === "prime" ? "Prime is a reference for variable-rate mortgages" : "Use this rate"}>
            <span className="rate-num">{r.rate.toFixed(2)}%</span>
            <span>{r.label}</span>
            <small>
              week of {r.observedOn} · {r.manual ? "manual entry" : "automatic"} · series {r.seriesId}
            </small>
          </button>
        ))}
      </div>
      <small className="block">
        {data.disclaimer} These are not the Bank of Canada policy rate.
      </small>
    </div>
  );
}

function Num({ label, value, set, step = "any", suffix, min = 0, help }: { label: string; value: number; set: (n: number) => void; step?: string; suffix?: string; min?: number; help?: string }) {
  return (
    <label>
      {label}
      {suffix && <small> ({suffix})</small>}
      <input type="number" inputMode="decimal" min={min} step={step} value={Number.isFinite(value) ? value : ""} onChange={(e) => set(e.target.value === "" ? NaN : Number(e.target.value))} aria-describedby={help ? label + "-help" : undefined} />
      {help && <small id={label + "-help"}>{help}</small>}
    </label>
  );
}

export function MortgageCalculator({ price: initial = 850000 }: { price?: number }) {
  const [tab, setTab] = useState<"Payment" | "Affordability" | "Closing costs" | "Compare rates">("Payment");
  const [price, setPrice] = useState(initial);
  const [down, setDown] = useState(Math.round(initial * 0.2));
  const [rate, setRate] = useState(NaN);
  const [rateSource, setRateSource] = useState("");
  const [rateType, setRateType] = useState<"Fixed" | "Variable">("Fixed");
  const [term, setTerm] = useState(5);
  const [amort, setAmort] = useState(25);
  const [frequency, setFrequency] = useState<Frequency>("Monthly");
  const [tax, setTax] = useState(Math.round(initial * 0.0075));
  const [homeIns, setHomeIns] = useState(120);
  const [condo, setCondo] = useState(0);
  const [heat, setHeat] = useState(150);
  const [extra, setExtra] = useState(0);
  const [extraFreq, setExtraFreq] = useState<Prepayment["frequency"]>("annual");
  const [firstTime, setFirstTime] = useState(false);
  const [toronto, setToronto] = useState(false);
  const [insOverride, setInsOverride] = useState<number | null>(null);
  const [showRows, setShowRows] = useState(false);

  const { data: rates } = useQuery({ queryKey: ["rates"], queryFn: () => request("mortgage/rates"), staleTime: 3600000 });
  const params = useParameters();
  // Default to the 5-year posted rate once loaded (still editable — it is a reference, not an offer).
  const five = rates?.rates?.find((r: Rate) => r.key === "conventional-5y");
  const effectiveRate = Number.isFinite(rate) ? rate : five ? five.rate : 5;
  const pick = (r: Rate) => {
    setRate(r.rate);
    setTerm(r.termYears || 5);
    setRateSource(r.label + " posted rate, week of " + r.observedOn);
  };

  const r = useMemo(
    () =>
      calculate({
        price,
        down,
        rate: effectiveRate,
        rateType,
        termYears: term,
        amortizationYears: amort,
        frequency,
        propertyTax: tax || 0,
        homeInsurance: homeIns || 0,
        condoFees: condo || 0,
        heating: heat || 0,
        prepayment: extra > 0 ? { amount: extra, frequency: extraFreq } : undefined,
        firstTime,
        toronto,
        rounding: "cent",
        insuranceOverride: insOverride,
        ...(params || {}),
      }),
    [price, down, effectiveRate, rateType, term, amort, frequency, tax, homeIns, condo, heat, extra, extraFreq, firstTime, toronto, insOverride, params],
  );
  // Anonymous usage record for the admin calculation report (after the visitor pauses).
  useEffect(() => {
    if (!r.ok) return;
    const t = setTimeout(() => {
      request("mortgage/calculate", {
        price, down, rate: effectiveRate, rateType, termYears: term, amortizationYears: amort, frequency,
        propertyTax: tax || 0, homeInsurance: homeIns || 0, condoFees: condo || 0, heating: heat || 0,
        ...(extra > 0 ? { prepayment: { amount: extra, frequency: extraFreq } } : {}),
        firstTime, toronto, rounding: "cent", insuranceOverride: insOverride,
        rateSource: Number.isFinite(rate) ? (rateSource || "Entered").slice(0, 80) : "Bank of Canada 5-year posted",
      }).catch(() => {});
    }, 4000);
    return () => clearTimeout(t);
  }, [r.ok, price, down, effectiveRate, term, amort, frequency, extra, extraFreq, firstTime, toronto]);

  return (
    <div className="mc">
      <RatePanel onPick={pick} />
      <div className="seg mc-tabs" role="tablist">
        {(["Payment", "Affordability", "Closing costs", "Compare rates"] as const).map((t) => (
          <button key={t} role="tab" type="button" aria-selected={tab === t} aria-pressed={tab === t} onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
      </div>

      {tab === "Payment" && (
        <div className="duo">
          <div>
            <div className="fields">
              <Num label="Purchase price" value={price} set={setPrice} step="1000" />
              <Num label="Down payment" value={down} set={setDown} step="1000" suffix={Number.isFinite(down / price) ? ((down / price) * 100).toFixed(1) + "%" : undefined} />
              <Num label="Down payment %" value={+((down / price) * 100).toFixed(2)} set={(p) => setDown(Math.round((price * p) / 100))} step="0.5" />
              <label>
                Loan amount
                <input readOnly value={r.ok ? cents(r.principal) : "—"} />
              </label>
              <Num label="Interest rate" suffix="%" value={effectiveRate} set={(n) => { setRate(n); setRateSource("Your rate"); }} step="0.01" help={rateSource || (five ? "Defaulting to the 5-year posted reference rate — enter your lender's rate." : undefined)} />
              <label>
                Rate type
                <select value={rateType} onChange={(e) => setRateType(e.target.value as any)}>
                  <option>Fixed</option>
                  <option>Variable</option>
                </select>
              </label>
              <Num label="Term" suffix="years" value={term} set={setTerm} step="1" min={0.5} />
              <label>
                Amortization
                <select value={amort} onChange={(e) => setAmort(Number(e.target.value))}>
                  {[10, 15, 20, 25, 30].map((y) => (
                    <option key={y} value={y}>{y} years</option>
                  ))}
                </select>
              </label>
              <label>
                Payment frequency
                <select value={frequency} onChange={(e) => setFrequency(e.target.value as Frequency)}>
                  {frequencyNames.map((f) => (
                    <option key={f}>{f}</option>
                  ))}
                </select>
              </label>
              <Num label="Property tax" suffix="per year" value={tax} set={setTax} step="100" />
              <Num label="Home insurance" suffix="per month" value={homeIns} set={setHomeIns} step="10" />
              <Num label="Condo fees" suffix="per month" value={condo} set={setCondo} step="10" />
              <Num label="Heating" suffix="per month" value={heat} set={setHeat} step="10" />
              <Num label="Extra payment" value={extra} set={setExtra} step="100" />
              <label>
                Extra payment timing
                <select value={extraFreq} onChange={(e) => setExtraFreq(e.target.value as any)}>
                  <option value="each-payment">With every payment</option>
                  <option value="annual">Once a year</option>
                  <option value="once">One-time lump sum</option>
                </select>
              </label>
              <label>
                Mortgage insurance premium
                <input
                  type="number"
                  min={0}
                  placeholder={r.ok ? String(Math.round(r.insurance.premium)) : ""}
                  value={insOverride ?? ""}
                  onChange={(e) => setInsOverride(e.target.value === "" ? null : Number(e.target.value))}
                />
                <small>Leave blank to use the CMHC premium schedule.</small>
              </label>
            </div>
            <label className="flex gap-3 items-center">
              <input type="checkbox" checked={toronto} onChange={(e) => setToronto(e.target.checked)} /> Property is in the City of Toronto
            </label>
            <label className="flex gap-3 items-center">
              <input type="checkbox" checked={firstTime} onChange={(e) => setFirstTime(e.target.checked)} /> First-time home buyer
            </label>
          </div>

          <div className="panel" aria-live="polite">
            {r.ok ? (
              <>
                <div className="eyebrow">{frequency} payment</div>
                <h3 className="!text-5xl">{cents(r.payment)}</h3>
                {[
                  ["Mortgage principal (incl. insurance)", cents(r.principal)],
                  ["Down payment", cents(down) + " (" + r.downPercent.toFixed(1) + "%)"],
                  ["Minimum down payment", cents(r.minimumDown)],
                  [
                    "Mortgage insurance",
                    r.insurance.required ? cents(r.insurance.premium) + " (" + (r.insurance.rate ?? 0).toFixed(2) + "%" + (r.insurance.overridden ? ", your figure" : "") + ")" : "Not required",
                  ],
                  ...(r.insurance.pst ? [["PST on premium (paid at closing)", cents(r.insurance.pst)]] : []),
                  ["Interest over the term", cents(r.termInterest)],
                  ["Balance at end of term", cents(r.termBalance)],
                  ["Total interest (full amortization)", cents(r.totalInterest)],
                  ["Total cost of borrowing + principal", cents(r.totalCost)],
                  ["Paid off in", r.payoffYears.toFixed(1) + " years"],
                  ...(r.interestSaved > 0 ? [["Interest saved by extra payments", cents(r.interestSaved)]] : []),
                ].map(([k, v]) => (
                  <div className="between py-2 border-b border-gray-200" key={k}>
                    {k}
                    <b>{v}</b>
                  </div>
                ))}
                <h4 className="pt-4 font-bold">Monthly housing costs</h4>
                {Object.entries({
                  "Mortgage (monthly equivalent)": r.monthly.mortgage,
                  "Property tax": r.monthly.propertyTax,
                  "Home insurance": r.monthly.homeInsurance,
                  "Condo fees": r.monthly.condoFees,
                  Heating: r.monthly.heating,
                })
                  .filter(([, v]) => v > 0)
                  .map(([k, v]) => (
                    <div className="between py-1" key={k}>
                      {k}
                      <span>{cents(v)}</span>
                    </div>
                  ))}
                <div className="between py-2 border-t border-gray-300 font-bold">
                  Total
                  <span>{cents(r.monthly.total)}</span>
                </div>
              </>
            ) : (
              <div role="alert">
                {r.errors.map((e) => (
                  <p key={e}>{e}</p>
                ))}
              </div>
            )}
          </div>

          {r.ok && (
            <div className="full">
              <h3 className="!text-2xl">Principal and interest by year</h3>
              <div style={{ height: 300 }} role="img" aria-label="Stacked bars of principal and interest paid each year; see the amortization table for exact values">
                <ResponsiveContainer>
                  <BarChart data={r.years.map((y) => ({ year: y.year, Principal: Math.round(y.principal), Interest: Math.round(y.interest) }))} barCategoryGap={2}>
                    <CartesianGrid vertical={false} stroke="#ececea" />
                    <XAxis dataKey="year" tickLine={false} axisLine={{ stroke: "#c9c9c5" }} tick={{ fontSize: 12, fill: "#58677a" }} />
                    <YAxis tickFormatter={(n) => "$" + Math.round(n / 1000) + "K"} tickLine={false} axisLine={false} width={56} tick={{ fontSize: 12, fill: "#58677a" }} />
                    <Tooltip formatter={(v: any) => money(Number(v))} labelFormatter={(y) => "Year " + y} cursor={{ fill: "#0d233910" }} />
                    <Legend iconType="square" />
                    <Bar dataKey="Principal" stackId="a" fill={PRINCIPAL} stroke="#fff" strokeWidth={1} />
                    <Bar dataKey="Interest" stackId="a" fill={INTEREST} stroke="#fff" strokeWidth={1} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <button type="button" className="outline-btn" aria-expanded={showRows} onClick={() => setShowRows(!showRows)}>
                {showRows ? "Hide" : "Show"} amortization schedule
              </button>
              {showRows && (
                <div className="mc-table">
                  <table>
                    <caption className="sr-only">Amortization schedule by year</caption>
                    <thead>
                      <tr>
                        <th>Year</th>
                        <th>Principal</th>
                        <th>Interest</th>
                        <th>Ending balance</th>
                      </tr>
                    </thead>
                    <tbody>
                      {r.years.map((y) => (
                        <tr key={y.year} className={y.year === Math.ceil(term) ? "term-end" : ""}>
                          <td>{y.year}{y.year === Math.ceil(term) ? " (end of term)" : ""}</td>
                          <td>{cents(y.principal)}</td>
                          <td>{cents(y.interest)}</td>
                          <td>{cents(y.balance)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {tab === "Affordability" && <Affordability rate={effectiveRate} />}
      {tab === "Closing costs" && <Closing price={price} down={down} amort={amort} />}
      {tab === "Compare rates" && <Compare principal={r.ok ? r.principal : price - down} amort={amort} frequency={frequency} rates={rates?.rates || []} own={effectiveRate} />}

      <small className="block mt-6">
        Estimates only, for information. Canadian fixed-rate mortgages compound semi-annually (variable: monthly, unless your lender says otherwise).
        Insurance premiums follow CMHC&apos;s published schedule; land transfer tax uses Ontario and City of Toronto rates that should be
        confirmed before closing. Rates shown are Bank of Canada posted reference rates, not offers. Consult a licensed mortgage professional.
      </small>
    </div>
  );
}

function useParameters() {
  const { data } = useQuery({ queryKey: ["mortgage-parameters"], queryFn: () => request("mortgage/parameters"), staleTime: 3600000 });
  return useMemo(() => fromClient(data), [data]);
}

function Affordability({ rate }: { rate: number }) {
  const params = useParameters();
  const [income, setIncome] = useState(150000);
  const [debts, setDebts] = useState(500);
  const [down, setDown] = useState(150000);
  const [tax, setTax] = useState(6000);
  const [heat, setHeat] = useState(150);
  const [condo, setCondo] = useState(0);
  const [amort, setAmort] = useState(25);
  const a = affordability({ income, debts, down, rate, amortizationYears: amort, propertyTax: tax, heating: heat, condoFees: condo, rules: params?.rules });
  return (
    <div className="duo">
      <div className="fields">
        <Num label="Gross household income" suffix="per year" value={income} set={setIncome} step="1000" />
        <Num label="Other debt payments" suffix="per month" value={debts} set={setDebts} step="50" />
        <Num label="Down payment" value={down} set={setDown} step="1000" />
        <Num label="Property tax" suffix="per year" value={tax} set={setTax} step="100" />
        <Num label="Heating" suffix="per month" value={heat} set={setHeat} step="10" />
        <Num label="Condo fees" suffix="per month" value={condo} set={setCondo} step="10" />
        <Num label="Amortization" suffix="years" value={amort} set={setAmort} step="5" />
      </div>
      <div className="panel">
        <div className="eyebrow">Estimated maximum price</div>
        <h3 className="!text-5xl">{money(a.maxPrice)}</h3>
        <div className="between py-2 border-b border-gray-200">Qualifying (stress-test) rate<b>{a.qualifyingRate.toFixed(2)}%</b></div>
        <div className="between py-2 border-b border-gray-200">Maximum mortgage payment<b>{money(a.maxPayment)}/mo</b></div>
        <div className="between py-2 border-b border-gray-200">Maximum mortgage<b>{money(a.maxLoan)}</b></div>
        <div className="between py-2">GDS / TDS limits<b>{a.gds}% / {a.tds}%</b></div>
        <small>{a.note}</small>
      </div>
    </div>
  );
}

function Closing({ price: p0, down: d0, amort }: { price: number; down: number; amort: number }) {
  const [price, setPrice] = useState(p0);
  const [down, setDown] = useState(d0);
  const [toronto, setToronto] = useState(false);
  const [firstTime, setFirstTime] = useState(false);
  const [legal, setLegal] = useState(2000);
  const [inspection, setInspection] = useState(500);
  const [title, setTitle] = useState(400);
  const [moving, setMoving] = useState(1500);
  const params = useParameters();
  const c = closingCosts({ price, down, amortizationYears: amort, toronto, firstTime, legal, inspection, titleInsurance: title, moving, ...(params || {}) });
  return (
    <div className="duo">
      <div>
        <div className="fields">
          <Num label="Purchase price" value={price} set={setPrice} step="1000" />
          <Num label="Down payment" value={down} set={setDown} step="1000" />
          <Num label="Legal fees" value={legal} set={setLegal} step="100" />
          <Num label="Home inspection" value={inspection} set={setInspection} step="50" />
          <Num label="Title insurance" value={title} set={setTitle} step="50" />
          <Num label="Moving" value={moving} set={setMoving} step="100" />
        </div>
        <label className="flex gap-3 items-center"><input type="checkbox" checked={toronto} onChange={(e) => setToronto(e.target.checked)} /> City of Toronto (municipal land transfer tax)</label>
        <label className="flex gap-3 items-center"><input type="checkbox" checked={firstTime} onChange={(e) => setFirstTime(e.target.checked)} /> First-time home buyer</label>
      </div>
      <div className="panel">
        {Object.entries(c.items)
          .filter(([, v]) => v !== 0)
          .map(([k, v]) => (
            <div className="between py-2 border-b border-gray-200" key={k}>
              {k}
              <b>{v < 0 ? "−" + money(-v) : money(v)}</b>
            </div>
          ))}
        <div className="between py-2 font-bold">Closing costs<span>{money(c.total)}</span></div>
        <div className="between py-2 font-bold">Cash needed incl. down payment<span>{money(c.cashNeeded)}</span></div>
        <small>Land transfer tax rates {params?.transferRules.status.startsWith("Verified") ? "verified" : "pending verification"} against Ontario and City of Toronto sources (in force from {params?.transferRules.effective || "2024-04-01"}). Legal, inspection and title figures are typical ranges you can edit.</small>
      </div>
    </div>
  );
}

function Compare({ principal, amort, frequency, rates, own }: { principal: number; amort: number; frequency: Frequency; rates: Rate[]; own: number }) {
  const [a, setA] = useState(own);
  const [b, setB] = useState(+(own - 0.5).toFixed(2));
  const options = [
    ...rates.filter((r) => r.key !== "prime").map((r) => ({ name: r.label + " (posted)", rate: r.rate })),
    { name: "Rate A", rate: a },
    { name: "Rate B", rate: b },
  ].filter((o) => Number.isFinite(o.rate) && principal > 0);
  return (
    <div>
      <div className="fields max-w-xl">
        <Num label="Rate A" suffix="%" value={a} set={setA} step="0.01" />
        <Num label="Rate B" suffix="%" value={b} set={setB} step="0.01" />
      </div>
      <div className="mc-table">
        <table>
          <caption className="sr-only">Payment by rate for a {money(principal)} mortgage</caption>
          <thead>
            <tr>
              <th>Rate</th>
              <th>%</th>
              <th>{frequency} payment</th>
              <th>Difference vs Rate A</th>
            </tr>
          </thead>
          <tbody>
            {options.map((o) => {
              const pay = regularPayment(principal, o.rate, amort, frequency);
              const base = regularPayment(principal, a, amort, frequency);
              return (
                <tr key={o.name}>
                  <td>{o.name}</td>
                  <td>{o.rate.toFixed(2)}</td>
                  <td>{cents(pay)}</td>
                  <td>{o.name === "Rate A" ? "—" : (pay - base >= 0 ? "+" : "−") + cents(Math.abs(pay - base))}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <small>Mortgage of {money(principal)} over {amort} years. Posted rates are reference rates; discounted rates are usually available.</small>
    </div>
  );
}
