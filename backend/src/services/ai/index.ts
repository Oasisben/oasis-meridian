import { fakeProvider } from "./fake.provider.js";
import { geminiProvider } from "./gemini.provider.js";

// Uses the real AI when a key is set, otherwise the free fake
export const ai = process.env.GEMINI_API_KEY ? geminiProvider : fakeProvider;
