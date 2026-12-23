import { z } from "zod";
import { frequencyNames, type Frequency } from "./mortgage";
const money = z.coerce.number().finite().min(0).max(1e9);
export const mortgageInput = z.object({
  price: money,
  down: money,
  rate: z.coerce.number().min(0).max(30),
  rateType: z.enum(["Fixed", "Variable"]).default("Fixed"),
  compounding: z.enum(["semi-annual", "monthly"]).optional(),
  termYears: z.coerce.number().min(0.5).max(10).default(5),
  amortizationYears: z.coerce.number().min(1).max(40).default(25),
  frequency: z.enum(frequencyNames as [Frequency, ...Frequency[]]).default("Monthly"),
  propertyTax: money.default(0),
  homeInsurance: money.default(0),
  condoFees: money.default(0),
  heating: money.default(0),
  prepayment: z.object({ amount: money, frequency: z.enum(["each-payment", "annual", "once"]), start: z.coerce.number().int().min(1).max(2000).optional() }).optional(),
  nonTraditional: z.boolean().default(false),
  firstTime: z.boolean().default(false),
  toronto: z.boolean().default(false),
  rounding: z.enum(["exact", "cent"]).default("exact"),
  convention: z.enum(["equivalent", "fcac"]).default("fcac"),
  insuranceOverride: money.nullish(),
  rateSource: z.string().max(80).default("Entered"),
  propertyId: z.string().uuid().optional(),
});
