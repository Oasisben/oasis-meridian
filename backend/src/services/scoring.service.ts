import type { Extraction } from "../validators/extraction.validator.js";

// The business rules live here. Change the numbers to match how an agency works
export function scoreLead(data: Extraction, hasEmail: boolean) {
  const reasons: { points: number; reason: string }[] = [];
  const add = (points: number, reason: string) => reasons.push({ points, reason });
  const days = data.moveWithinDays;

  if (days !== null && days <= 30) add(35, "Needs the property within 30 days");
  else if (days !== null && days <= 90) add(20, "Needs the property within 31-90 days");

  if (data.budgetMin !== null || data.budgetMax !== null) add(25, "Stated a budget");
  if (data.preferredLocation) add(15, "Stated a location");
  if (data.propertyType && data.transactionType) add(15, "Clear about what they want");
  if (hasEmail) add(10, "Gave an email address");

  const score = reasons.reduce((total, r) => total + r.points, 0);
  const priority = score >= 70 ? "HIGH" : score >= 40 ? "MEDIUM" : "LOW";

  return { score, priority, reasons } as const;
}
