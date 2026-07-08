import { GoogleGenerativeAI } from '@google/generative-ai';

export interface EmbeddingProvider {
  embedText(text: string): Promise<number[]>;
  embedBatch(texts: string[]): Promise<number[][]>;
}

export class GeminiEmbeddingProvider implements EmbeddingProvider {
  private genAI: GoogleGenerativeAI;
  private modelName = 'gemini-embedding-2';

  constructor(apiKey: string) {
    this.genAI = new GoogleGenerativeAI(apiKey);
  }

  async embedText(text: string): Promise<number[]> {
    const model = this.genAI.getGenerativeModel({ model: this.modelName });
    const result = await model.embedContent(text);
    return result.embedding.values;
  }

  async embedBatch(texts: string[]): Promise<number[][]> {
    const model = this.genAI.getGenerativeModel({ model: this.modelName });
    const BATCH_LIMIT = 100;
    const allEmbeddings: number[][] = [];

    for (let i = 0; i < texts.length; i += BATCH_LIMIT) {
      const chunk = texts.slice(i, i + BATCH_LIMIT);
      const requests = chunk.map((text) => ({
        content: { role: 'user', parts: [{ text }] }
      }));
      
      let success = false;
      let retries = 0;
      const MAX_RETRIES = 5;

      while (!success && retries < MAX_RETRIES) {
        try {
          const result = await model.batchEmbedContents({ requests });
          allEmbeddings.push(...result.embeddings.map((e) => e.values));
          success = true;
          // Add a small delay between batches to help avoid hitting the RPM limit
          await new Promise(resolve => setTimeout(resolve, 500));
        } catch (error: any) {
          if (error.status === 429 || error.message?.includes('429')) {
            retries++;
            console.warn(`[Gemini API] Rate limit hit. Retrying chunk ${i} (attempt ${retries}/${MAX_RETRIES}) in 3 seconds...`);
            await new Promise(resolve => setTimeout(resolve, 3000)); // wait 3 seconds
          } else {
            throw error; // Rethrow if it's not a rate limit issue
          }
        }
      }

      if (!success) {
        throw new Error(`Failed to embed batch after ${MAX_RETRIES} retries due to rate limits.`);
      }
    }

    return allEmbeddings;
  }
}
