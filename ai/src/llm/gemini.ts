import { GoogleGenerativeAI } from '@google/generative-ai';
import { LLMProvider } from './provider';

export class GeminiLLMProvider implements LLMProvider {
  private genAI: GoogleGenerativeAI;
  private modelName = 'gemini-2.5-flash';

  constructor(apiKey: string) {
    this.genAI = new GoogleGenerativeAI(apiKey);
  }

  async generateResponse(prompt: string, systemInstruction?: string): Promise<string> {
    const model = this.genAI.getGenerativeModel({
      model: this.modelName,
      systemInstruction,
    });

    const result = await model.generateContent(prompt);
    return result.response.text();
  }
}
