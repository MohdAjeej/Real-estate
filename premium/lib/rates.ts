import { db } from "./db";
import { z } from "zod";

/**
 * Bank of Canada Valet series, verified 2026-12-23 against
 * https://www.bankofcanada.ca/valet/series/<id>/json (labels below are the
 * Bank's own). These are weekly posted rates offered by chartered banks —
 * reference rates, not offers. The policy rate is deliberately not used.
 */
export const series = [
  { key: "conventional-1y", id: "V80691333", label: "Conventional mortgage, 1-year", termYears: 1 },
  { key: "conventional-3y", id: "V80691334", label: "Conventional mortgage, 3-year", termYears: 3 },
  { key: "conventional-5y", id: "V80691335", label: "Conventional mortgage, 5-year", termYears: 5 },
  { key: "prime", id: "V80691311", label: "Prime rate", termYears: null },
] as const;
export const valet = "https://www.bankofcanada.ca/valet";
export const sourcePage =
  "https://www.bankofcanada.ca/rates/banking-and-financial-statistics/posted-interest-rates-offered-by-chartered-banks/";

const observations = z.object({
  seriesDetail: z.record(z.string(), z.object({ label: z.string() })),
  observations: z.array(
    z.object({ d: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }).catchall(z.unknown()),
  ),
});

export function parseObservations(id: string, body: unknown) {
  const data = observations.parse(body);
  return data.observations
    .map((o) => {
      const v = (o[id] as { v?: string } | undefined)?.v;
      return { observedOn: o.d, rate: v == null || String(v).trim() === "" ? NaN : Number(v) };
    })
    .filter((x) => Number.isFinite(x.rate) && x.rate >= 0 && x.rate < 30);
}

export async function syncRates(recent = 12, fetcher: typeof fetch = fetch) {
  const fetchedAt = new Date();
  const results: { key: string; ok: boolean; observedOn?: string; rate?: number; error?: string }[] = [];
  for (const s of series) {
    try {
      const r = await fetcher(`${valet}/observations/${s.id}/json?recent=${recent}`, {
        signal: AbortSignal.timeout(15000),
        headers: { Accept: "application/json" },
      });
      if (!r.ok) throw Error("HTTP " + r.status);
      const rows = parseObservations(s.id, await r.json());
      if (!rows.length) throw Error("No observations");
      for (const row of rows)
        await db.mortgageRateHistory.upsert({
          where: { seriesId_observedOn: { seriesId: s.id, observedOn: new Date(row.observedOn) } },
          create: { seriesId: s.id, observedOn: new Date(row.observedOn), rate: row.rate },
          update: { rate: row.rate },
        });
      const latest = rows.reduce((a, b) => (a.observedOn > b.observedOn ? a : b));
      const data = {
        key: s.key,
        label: s.label,
        termYears: s.termYears,
        rate: latest.rate,
        observedOn: new Date(latest.observedOn),
        fetchedAt,
        source: "Bank of Canada",
        sourceUrl: `${valet}/observations/${s.id}/json`,
        manual: false,
      };
      await db.mortgageRate.upsert({ where: { seriesId: s.id }, create: { seriesId: s.id, ...data }, update: data });
      results.push({ key: s.key, ok: true, observedOn: latest.observedOn, rate: latest.rate });
    } catch (e: any) {
      results.push({ key: s.key, ok: false, error: String(e?.message || e).slice(0, 200) });
    }
  }
  return { fetchedAt, results };
}

/** Returns stored rates. Refreshes when the newest fetch is older than maxAgeHours. */
export async function currentRates(maxAgeHours = 12) {
  let rows = await db.mortgageRate.findMany({ orderBy: { termYears: "asc" } });
  const newest = rows.reduce((a, r) => Math.max(a, r.fetchedAt.getTime()), 0);
  let error: string | null = null;
  if (!rows.length || Date.now() - newest > maxAgeHours * 3600000) {
    try {
      const r = await syncRates();
      if (r.results.some((x) => !x.ok))
        error = r.results.filter((x) => !x.ok).map((x) => x.key + ": " + x.error).join("; ");
      rows = await db.mortgageRate.findMany({ orderBy: { termYears: "asc" } });
    } catch (e: any) {
      error = String(e?.message || e);
    }
  }
  return {
    error,
    rates: rows.map((r) => ({
      key: r.key,
      seriesId: r.seriesId,
      label: r.label,
      termYears: r.termYears,
      rate: Number(r.rate),
      observedOn: r.observedOn.toISOString().slice(0, 10),
      fetchedAt: r.fetchedAt.toISOString(),
      source: r.source,
      sourceUrl: r.sourceUrl,
      manual: r.manual,
    })),
    sourcePage,
    disclaimer:
      "Weekly posted rates offered by chartered banks, published by the Bank of Canada. These are reference rates, not mortgage offers or personalized quotes. Lenders' actual rates are often lower or higher.",
  };
}
