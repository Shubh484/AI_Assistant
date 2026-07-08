export * from './chunking';
export * from './embeddings/gemini';
export * from './llm/provider';
export * from './llm/gemini';

export interface RetrievedChunk {
  text: string;
  metadata?: any;
  score?: number;
}

export class RAGService {
  constructor(
    private embeddingProvider: { embedText(text: string): Promise<number[]> },
    private llmProvider: { generateResponse(prompt: string, systemInstruction?: string): Promise<string> },
    private vectorStore: { search(embedding: number[], topK: number, filter?: any): Promise<RetrievedChunk[]> }
  ) {}

  async askQuestion(question: string, systemPrompt?: string, filter?: any): Promise<{ answer: string; sources: RetrievedChunk[] }> {
    // 1. Embed the question
    const queryEmbedding = await this.embeddingProvider.embedText(question);

    // 2. Search vector store
    const chunks = await this.vectorStore.search(queryEmbedding, 5, filter);

    // 3. Build context
    const contextText = chunks.map((c, i) => `[Source ${i + 1}]:\n${c.text}`).join('\n\n');
    
    // 4. Generate answer
    const prompt = `Context information is below.
---------------------
${contextText}
---------------------
Given the context information and no prior knowledge, answer the user's question.
If the answer is not in the context, just say that you don't know based on the provided documents.

Question: ${question}
Answer:`;

    const answer = await this.llmProvider.generateResponse(prompt, systemPrompt);

    return { answer, sources: chunks };
  }
}
