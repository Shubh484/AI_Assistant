export interface LLMProvider {
  generateResponse(prompt: string, systemInstruction?: string): Promise<string>;
}
