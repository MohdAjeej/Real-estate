import { db } from "./db";
import { insuranceRules, transferTax, type InsuranceRules, type TransferTaxRules } from "./mortgage";
import { z } from "zod";

/**
 * Date-versioned calculator parameters. Code constants seed version 1; an
 * administrator can add a new version with a future effective date (e.g. when
 * CMHC or a municipality changes rates). The version in force is the newest
 * one whose effective date has arrived.
 */
const tier = z.tuple([z.number().nullable(), z.number().min(0)]);
const insurance = z.object({
  tiers: z.array(tier).min(1),
  nonTraditional95: z.number().min(0),
  amortizationSurcharge: z.number().min(0),
  maxInsuredPrice: z.number().positive(),
  maxAmortization: z.number().int(),
  maxAmortizationEligible: z.number().int(),
  pstProvinces: z.record(z.string(), z.number().min(0).max(1)),
  downPayment: z.array(tier).min(1),
  uninsurablePriceMinimum: z.number().positive(),
});
const tax = z.object({ sourceUrl: z.string().url(), tiers: z.array(tier).min(1), firstTimeRefundMax: z.number().min(0) });
const transfer = z.object({ ontario: tax, toronto: tax });
export const parameterSchemas = { "cmhc-insurance": insurance, "land-transfer-tax": transfer } as const;
export type ParameterKey = keyof typeof parameterSchemas;

// JSON cannot hold Infinity: store the open top tier as null.
const enc = (t: [number, number][]) => t.map(([c, r]) => [Number.isFinite(c) ? c : null, r]);
const dec = (t: [number | null, number][]) => t.map(([c, r]) => [c ?? Infinity, r]) as [number, number][];

export async function ensureParameters() {
  const seeds = [
    {
      key: "cmhc-insurance",
      effectiveFrom: new Date(insuranceRules.effective),
      data: { ...insuranceRules, tiers: enc(insuranceRules.tiers), downPayment: enc(insuranceRules.downPayment), effective: undefined, status: undefined, source: undefined, sourceUrl: undefined },
      source: insuranceRules.source,
      sourceUrl: insuranceRules.sourceUrl,
      status: "Pending Verification",
      notes: insuranceRules.status,
    },
    {
      key: "land-transfer-tax",
      effectiveFrom: new Date(transferTax.effective),
      data: { ontario: { ...transferTax.ontario, tiers: enc(transferTax.ontario.tiers) }, toronto: { ...transferTax.toronto, tiers: enc(transferTax.toronto.tiers) } },
      source: "Ontario Ministry of Finance; City of Toronto",
      sourceUrl: transferTax.ontario.sourceUrl,
      status: "Pending Verification",
      notes: transferTax.status,
    },
  ];
  for (const s of seeds)
    await db.financialParameter.upsert({
      where: { key_effectiveFrom: { key: s.key, effectiveFrom: s.effectiveFrom } },
      create: { ...s, data: JSON.parse(JSON.stringify(s.data)) },
      update: {},
    });
}

let cache: { at: number; value: Awaited<ReturnType<typeof load>> } | null = null;
async function load() {
  await ensureParameters();
  const now = new Date();
  const pick = (key: string) => db.financialParameter.findFirst({ where: { key, effectiveFrom: { lte: now } }, orderBy: { effectiveFrom: "desc" } });
  const [ins, ltt] = await Promise.all([pick("cmhc-insurance"), pick("land-transfer-tax")]);
  const i = ins ? insurance.safeParse(ins.data) : null;
  const t = ltt ? transfer.safeParse(ltt.data) : null;
  const rules: InsuranceRules =
    i?.success && ins
      ? { ...i.data, tiers: dec(i.data.tiers as any), downPayment: dec(i.data.downPayment as any), effective: ins.effectiveFrom.toISOString().slice(0, 10), source: ins.source, sourceUrl: ins.sourceUrl, status: ins.status + (ins.notes ? ": " + ins.notes : "") }
      : insuranceRules;
  const transferRules: TransferTaxRules =
    t?.success && ltt
      ? {
          effective: ltt.effectiveFrom.toISOString().slice(0, 10),
          status: ltt.status + (ltt.notes ? ": " + ltt.notes : ""),
          ontario: { ...t.data.ontario, tiers: dec(t.data.ontario.tiers as any) },
          toronto: { ...t.data.toronto, tiers: dec(t.data.toronto.tiers as any) },
        }
      : transferTax;
  return { rules, transferRules, meta: { insurance: ins && { id: ins.id, status: ins.status, effectiveFrom: ins.effectiveFrom }, transferTax: ltt && { id: ltt.id, status: ltt.status, effectiveFrom: ltt.effectiveFrom } } };
}
export async function currentParameters() {
  if (cache && Date.now() - cache.at < 300000) return cache.value;
  const value = await load();
  cache = { at: Date.now(), value };
  return value;
}
export function clearParameterCache() {
  cache = null;
}
/** Serialisable form for the browser (Infinity → null). */
export function forClient(p: { rules: InsuranceRules; transferRules: TransferTaxRules }) {
  return JSON.parse(JSON.stringify(p, (_k, v) => (v === Infinity ? null : v)));
}
export { fromClient } from "./parameters-client";
