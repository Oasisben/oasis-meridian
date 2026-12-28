import type { AiProvider } from "./provider.js";

// Stand-in for a real AI: simple pattern matching, free and predictable
export const fakeProvider: AiProvider = {
  name: "fake",
  async draftReply({ customerName, repName }) {
    return `Hello ${customerName}, this is ${repName}. Thank you for your enquiry. When is a good time to discuss what you need?`;
  },
  async extract(message) {
    const evidence: Record<string, string> = {};
    const find = (field: string, pattern: RegExp) => {
      const match = message.match(pattern);
      if (match) evidence[field] = match[0];
      return match;
    };

    const rent = find("transactionType", /\brent\w*/i);
    const buy = rent ? null : find("transactionType", /\b(buy|purchase)\w*/i);
    const home = find("propertyType", /\b(flat|apartment|house|duplex|bedroom)\b/i);
    const land = home ? null : find("propertyType", /\b(land|plot)\b/i);
    const location = find("preferredLocation", /\b(Gwarinpa|Maitama|Wuse|Jabi|Lugbe|Asokoro|Kubwa)\b/i);
    const budget = find("budgetMax", /(\d+(?:\.\d+)?)\s*(m\b|million)/i);
    const urgent = find("moveWithinDays", /\b(urgent\w*|immediately|asap)\b/i);

    return {
      transactionType: rent ? "RENT" : buy ? "SALE" : null,
      propertyType: home ? "RESIDENTIAL" : land ? "LAND" : null,
      preferredLocation: location?.[0] ?? null,
      budgetMin: null,
      budgetMax: budget ? Math.round(Number(budget[1]) * 1_000_000) : null,
      moveWithinDays: urgent ? 7 : null,
      requirements: message.match(/\d+[ -]?bedroom/gi) ?? [],
      summary: message.slice(0, 150),
      evidence,
    };
  },
};
