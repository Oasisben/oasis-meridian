import { z } from "zod";

const optionalText = z.preprocess(
  (value) =>
    typeof value === "string" && value.trim() === ""
      ? undefined
      : value,
  z.string().trim().optional()
);

export const optionalEmail = z.preprocess(
  (value) =>
    typeof value === "string" && value.trim() === ""
      ? undefined
      : value,
  z.email().trim().toLowerCase().optional()
);

const optionalNumber = z.preprocess(
  (value) => value === "" || value === null ? undefined : value,
  z.coerce.number().nonnegative().optional()
);

export const createLeadSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required"),
  lastName: z.string().trim().min(1, "Last name is required"),
  phone: z.string().trim().min(10, "Enter a valid phone number"),
  email: optionalEmail,
  source: z.enum([
    "WHATSAPP",
    "INSTAGRAM",
    "FACEBOOK",
    "WEBSITE",
    "REFERRAL",
    "PHONE_CALL",
    "WALK_IN",
    "OTHER",
  ]).default("OTHER"),
  propertyType: z.enum([
    "LAND",
    "RESIDENTIAL",
    "COMMERCIAL",
    "INDUSTRIAL",
    "OTHER",
  ]).optional(),
  transactionType: z.enum([
    "SALE",
    "RENT",
    "LEASE",
  ]).optional(),
  preferredLocation: optionalText,
  budgetMin: optionalNumber,
  budgetMax: optionalNumber,
  timeline: optionalText,
}).refine(
  (data) =>
    data.budgetMin === undefined ||
    data.budgetMax === undefined ||
    data.budgetMin <= data.budgetMax,
  {
    message: "Minimum budget cannot exceed maximum budget",
    path: ["budgetMax"],
  }
);

export type CreateLeadInput = z.infer<typeof createLeadSchema>;
