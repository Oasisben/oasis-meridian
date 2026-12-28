import { prisma } from "../lib/prisma.js";
import { extractionSchema } from "../validators/extraction.validator.js";
import { fakeProvider } from "./ai/fake.provider.js";
import { geminiProvider } from "./ai/gemini.provider.js";

// Uses the real AI when a key is set, otherwise the free fake
const provider = process.env.GEMINI_API_KEY ? geminiProvider : fakeProvider;

export async function processEnquiry(enquiryId: string) {
  try {
    const enquiry = await prisma.enquiry.findUniqueOrThrow({
      where: { id: enquiryId },
    });

    const data = extractionSchema.parse(await provider.extract(enquiry.message));

    // Keep only quotes that really appear in the customer's message
    data.evidence = Object.fromEntries(
      Object.entries(data.evidence).filter(([, quote]) =>
        enquiry.message.includes(quote)
      )
    );

    // Both updates succeed or neither does. "undefined" leaves a column alone
    await prisma.$transaction([
      prisma.enquiry.update({
        where: { id: enquiryId },
        data: {
          extracted: data,
          extractionStatus: "COMPLETED",
          extractionModel: provider.name,
        },
      }),
      prisma.lead.update({
        where: { id: enquiry.leadId },
        data: {
          transactionType: data.transactionType ?? undefined,
          propertyType: data.propertyType ?? undefined,
          preferredLocation: data.preferredLocation ?? undefined,
          budgetMin: data.budgetMin ?? undefined,
          budgetMax: data.budgetMax ?? undefined,
          timeline:
            data.moveWithinDays === null
              ? undefined
              : `Within ${data.moveWithinDays} days`,
        },
      }),
    ]);
  } catch (error) {
    console.error("Extraction failed:", error);

    await prisma.enquiry
      .update({ where: { id: enquiryId }, data: { extractionStatus: "FAILED" } })
      .catch((e) => console.error("Could not mark enquiry as failed:", e));
  }
}
