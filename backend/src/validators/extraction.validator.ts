import { z } from "zod";

export const extractionSchema = z.object({
  transactionType: z.enum(["SALE", "RENT", "LEASE"]).nullable(),
  propertyType: z
    .enum(["LAND", "RESIDENTIAL", "COMMERCIAL", "INDUSTRIAL", "OTHER"])
    .nullable(),
  preferredLocation: z.string().nullable(),
  budgetMin: z.number().nonnegative().nullable(),
  budgetMax: z.number().nonnegative().nullable(),
  moveWithinDays: z.number().int().nonnegative().nullable(),
  requirements: z.array(z.string()),
  summary: z.string(),
  evidence: z.record(z.string(), z.string()),
}).refine(
  (d) => d.budgetMin === null || d.budgetMax === null || d.budgetMin <= d.budgetMax,
  { message: "Minimum budget cannot exceed maximum budget", path: ["budgetMax"] }
);

export type Extraction = z.infer<typeof extractionSchema>;
