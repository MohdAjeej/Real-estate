import type { InsuranceRules, TransferTaxRules } from "./mortgage";
/** Rebuilds parameter objects received as JSON (null → Infinity for open top tiers). */
export function fromClient(p: any): { rules: InsuranceRules; transferRules: TransferTaxRules } | null {
  if (!p?.rules || !p?.transferRules) return null;
  const fix = (t: any) => (t as [number | null, number][]).map(([c, r]) => [c ?? Infinity, r]) as [number, number][];
  return {
    rules: { ...p.rules, tiers: fix(p.rules.tiers), downPayment: fix(p.rules.downPayment) },
    transferRules: {
      ...p.transferRules,
      ontario: { ...p.transferRules.ontario, tiers: fix(p.transferRules.ontario.tiers) },
      toronto: { ...p.transferRules.toronto, tiers: fix(p.transferRules.toronto.tiers) },
    },
  };
}
