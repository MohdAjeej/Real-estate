"use client";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { intake, estimate, policy } from "@/lib/rules";
import { request, useNotice } from "./site";
import { money, types, cities } from "@/lib/data";
import { Button } from "./ui/button";
import { MortgageCalculator } from "./mortgage";
export function Inquiry({
  kind = "Buyer",
  propertyId,
  address = "",
  city = "",
  defaults = {},
}: {
  defaults?: Record<string, string>;
  kind?: string;
  propertyId?: string;
  address?: string;
  city?: string;
}) {
  const [done, set] = useState(""),
    [error, fail] = useState("");
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<any>({
    resolver: zodResolver(intake) as any,
    defaultValues: {
      kind,
      propertyId,
      city: city || defaults.city || "",
      address,
      type: defaults.type || "",
      max: defaults.max || "",
      beds: defaults.beds || "",
    },
  });
  const valuation = kind === "Seller";
  const seller = ["Seller", "Landlord"].includes(kind),
    simple = [
      "Contact",
      "Consultation",
      "Viewing",
      "Open house",
      "Development",
    ].includes(kind);
  const field = (k: string, l: string, t = "text", required = false, full = false) => (
    <label className={full ? "full" : undefined}>
      {l}
      {required && " *"}
      <input type={t} required={required} min={t === "number" ? 0 : undefined} step={k === "baths" ? 0.5 : undefined} {...register(k)} />
    </label>
  );
  const select = (k: string, l: string, options: string[]) => (
    <label>
      {l}
      <select {...register(k)}>
        <option value="">Select</option>
        {options.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
    </label>
  );
  if (done)
    return (
      <div className="panel" role="status">
        <h3>Request received</h3>
        <p>{done}</p>
      </div>
    );
  return (
    <form
      className="panel"
      onSubmit={handleSubmit(async (data) => {
        fail("");
        try {
          if (data.when) data.when = new Date(data.when).toISOString();
          data.campaign = (
            new URLSearchParams(location.search).get("utm_campaign") ||
            sessionStorage.getItem("harbour-campaign") ||
            ""
          ).slice(0, 150);
          const res = await request("leads", data);
          set(
            res.estimate
              ? "Illustrative median sale price " +
                  money(res.estimate) +
                  " from " +
                  res.count +
                  " recent comparable records. This is not an appraisal."
              : seller
                ? "Your request is ready for review. An estimate needs at least three comparable sales."
                : "Your details were saved. Requested times are subject to confirmation.",
          );
        } catch (e: any) {
          fail(e.message);
        }
      })}
    >
      <h3>
        {valuation
          ? "Request your free home valuation"
          : kind === "Tenant"
            ? "Rental application"
            : kind === "Landlord"
              ? "Register your property"
              : kind === "Contact"
                ? "Send a message"
                : kind + " request"}
      </h3>
      <div className="fields">
        {field("name", "Full Name", "text", true)}
        {field("email", "Email Address", "email", true)}
        {field("phone", "Phone Number", "tel", valuation)}
        {select("city", valuation ? "City" : "Location", Object.keys(cities))}
        {seller && (
          <>
            {field("address", "Property Address", "text", valuation, true)}
          </>
        )}
        {!simple && (
          <>
            {select("type", "Property Type", types)}
            {field("beds", valuation ? "Number of Bedrooms" : "Bedrooms", "number")}
            {field("baths", valuation ? "Number of Bathrooms" : "Bathrooms", "number")}
            {seller && field("size", "Approximate Property Size (sq. ft.)", "number")}
            {select("timing", valuation ? "Expected Selling Timeline" : "Timeline", [
              "Within 30 days",
              "1–3 months",
              "3–6 months",
              "Later",
            ])}
            {!seller && (
              <>
                {field("min", "Minimum CAD", "number")}
                {field("max", "Maximum CAD", "number")}
                {select("mortgage", "Financing", [
                  "Pre-approved",
                  "Cash",
                  "Need advice",
                  "Not started",
                ])}
                {select("intent", "Intended use", ["Personal", "Investment"])}
              </>
            )}
          </>
        )}
        {!valuation && (
          <label className="full">
            Preferred appointment (your local time)
            <input type="datetime-local" {...register("when")} />
          </label>
        )}
        <label className="full">
          {valuation ? "Additional Information" : "Additional requirements"}
          <textarea {...register("message")} />
        </label>
        <label className="full flex gap-3 items-center">
          <input type="checkbox" {...register("consent")} />I agree to be
          contacted about this request.
        </label>
      </div>
      <div role="alert" className="text-red-800">
        {error ||
          Object.entries(errors)
            .map(([k, e]) => k + " · " + e?.message)
            .join(" · ")}
      </div>
      <Button disabled={isSubmitting}>
        {isSubmitting ? "Saving…" : valuation ? "Request My Free Home Valuation" : "Send request →"}
      </Button>
    </form>
  );
}
export function Newsletter({
  sms,
  whatsapp,
}: {
  sms: boolean;
  whatsapp: boolean;
}) {
  const [channel, set] = useState("Email");
  const say = useNotice((s) => s.say);
  return (
    <form
      className="tools"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = e.currentTarget;
        try {
          await request("subscribe", Object.fromEntries(new FormData(f)));
          say("Subscription request received");
          f.reset();
          set("Email");
        } catch (e: any) {
          say(e.message);
        }
      }}
    >
      <input
        name="email"
        type="email"
        placeholder="Email address"
        aria-label="Email"
        required
      />
      {(sms || whatsapp) && (
        <select
          aria-label="Contact preference"
          value={channel}
          onChange={(e) => set(e.target.value)}
          name="channel"
        >
          <option>Email</option>
          {sms && <option>SMS</option>}
          {whatsapp && <option>WhatsApp</option>}
        </select>
      )}
      {channel !== "Email" && (
        <input
          type="tel"
          name="phone"
          aria-label="Phone with country code"
          placeholder="+14165550123"
          pattern="[+][1-9][0-9]{7,14}"
          required
        />
      )}
      <label className="flex items-center gap-2">
        <input type="checkbox" name="consent" required />
        Send me {channel} updates. I can unsubscribe anytime.
      </label>
      <Button>Subscribe</Button>
    </form>
  );
}
/**
 * Mortgage tools (Bank of Canada reference rates, CMHC insurance, all payment
 * frequencies, amortization) followed by the original investment estimator.
 */
export function Calculator({ price = 850000 }: { price?: number }) {
  return (
    <>
      <MortgageCalculator price={price} />
      <details className="mt-10">
        <summary className="text-xl">Investment and rental cash-flow estimate</summary>
        <InvestmentCalculator price={price} />
      </details>
    </>
  );
}
export function InvestmentCalculator({ price = 850000 }: { price?: number }) {
  const [v, set] = useState([
      price,
      Math.round(price * 0.2),
      4.5,
      25,
      3500,
      3200,
      600,
      2500,
    ]),
    [toronto, change] = useState(true);
  const [p, d, r, y, m, rent, c, f] = v;
  const x = estimate(p, d, r, y, m, rent, c, f, toronto);
  return (
    <div className="duo">
      <div>
        <div className="fields">
          {[
            "Home price",
            "Down payment",
            "Annual rate (%)",
            "Years",
            "Monthly payment budget",
            "Monthly rent",
            "Monthly operating costs",
            "Other closing costs",
          ].map((label, i) => (
            <label key={i}>
              {label}
              <input
                type="number"
                min="0"
                step="any"
                value={v[i] || ""}
                onChange={(e) =>
                  set(v.map((n, j) => (i === j ? Number(e.target.value) : n)))
                }
              />
            </label>
          ))}
        </div>
        <label className="flex gap-3 items-center">
          <input
            type="checkbox"
            checked={toronto}
            onChange={(e) => change(e.target.checked)}
          />
          Inside Toronto
        </label>
      </div>
      <div className="panel">
        {p > 0 &&
        d <= p &&
        r <= 100 &&
        y > 0 &&
        y <= 50 &&
        v.every((n) => n >= 0 && Number.isFinite(n)) ? (
          <>
            <h3>{money(x.mortgage)} / month</h3>
            {Object.entries({
              "Down payment": ((d * 100) / p).toFixed(1) + "%",
              "Price at payment budget": money(x.affordability),
              "Ontario transfer tax": money(x.ontario),
              "Toronto transfer tax": money(x.city),
              "Closing estimate": money(x.closing),
              "Monthly cash flow": money(x.flow),
              "Gross yield": x.yield.toFixed(2) + "%",
              "Cash return": Number.isFinite(x.roi)
                ? x.roi.toFixed(2) + "%"
                : "N/A",
            }).map(([k, n]) => (
              <div className="between py-2 border-b border-gray-200" key={k}>
                {k}
                <b>{n}</b>
              </div>
            ))}
          </>
        ) : (
          <p>Check your amounts, term and rate.</p>
        )}
      </div>
      <small className="full">
        Illustrative CAD estimates using fixed semi-annual compounding and
        historical residential tax parameters dated {policy.effective}. Excludes
        rebates, insurance, special levies and loan qualification. Verify
        current rates before making decisions.
      </small>
    </div>
  );
}
