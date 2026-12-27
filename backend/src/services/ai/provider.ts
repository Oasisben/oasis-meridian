// Any AI provider only has to satisfy this shape
export interface ExtractionProvider {
  name: string;
  // "unknown" because AI output is not trusted until Zod has checked it
  extract(message: string): Promise<unknown>;
}
