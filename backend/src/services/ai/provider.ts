export interface DraftInput {
  customerName: string;
  repName: string;
  message: string;
}

// Any AI provider only has to satisfy this shape
export interface AiProvider {
  name: string;
  // "unknown" because AI output is not trusted until Zod has checked it
  extract(message: string): Promise<unknown>;
  draftReply(input: DraftInput): Promise<string>;
}
