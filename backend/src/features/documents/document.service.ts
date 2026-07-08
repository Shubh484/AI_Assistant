import fs from 'fs';
import pdfParse from 'pdf-parse';
import mongoose from 'mongoose';
import { Doc, DocumentChunk } from './document.model';
import { Organization } from '../organizations/organization.model';
import { ApiError } from '../../middleware/errorHandler';
import { chunkText, GeminiEmbeddingProvider, RAGService, GeminiLLMProvider, RetrievedChunk } from 'ai-assistant-ai';
import { env } from '../../config/env';

// Initialize AI Providers
const embeddingProvider = new GeminiEmbeddingProvider(env.GEMINI_API_KEY || '');
const llmProvider = new GeminiLLMProvider(env.GEMINI_API_KEY || '');

// Adapter for VectorStore using MongoDB Atlas $vectorSearch
const vectorStore = {
  async search(embedding: number[], topK: number, filter: any = {}): Promise<RetrievedChunk[]> {
    // Requires MongoDB Atlas Vector Search index named 'vector_index'
    try {
      const results = await DocumentChunk.aggregate([
        {
          $vectorSearch: {
            index: 'vector_index',
            path: 'embedding',
            queryVector: embedding,
            numCandidates: topK * 10,
            limit: topK,
            filter,
          },
        },
        {
          $project: {
            text: 1,
            metadata: 1,
            score: { $meta: 'vectorSearchScore' },
          },
        },
      ]);
      return results as RetrievedChunk[];
    } catch (error) {
      console.warn('Atlas Vector Search failed/not available. Falling back to local in-memory cosine similarity search.');
      // Fallback for local MongoDB without Atlas Vector Search
      const allChunks = await DocumentChunk.find(filter);
      
      const scoredChunks = allChunks.map((chunk) => {
        let dotProduct = 0;
        let normA = 0;
        let normB = 0;
        for (let i = 0; i < embedding.length; i++) {
          dotProduct += embedding[i] * chunk.embedding[i];
          normA += embedding[i] * embedding[i];
          normB += chunk.embedding[i] * chunk.embedding[i];
        }
        const score = dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
        return {
          text: chunk.text,
          metadata: chunk.metadata,
          score,
        };
      });

      // Sort by descending score and slice topK
      scoredChunks.sort((a, b) => b.score - a.score);
      return scoredChunks.slice(0, topK) as RetrievedChunk[];
    }
  },
};

const ragService = new RAGService(embeddingProvider, llmProvider, vectorStore);

export async function uploadDocument(
  orgId: string,
  userId: string,
  file: Express.Multer.File
) {
  const org = await Organization.findById(orgId);
  if (!org) throw new ApiError(404, 'Organization not found');

  // Check document limits
  const docCount = await Doc.countDocuments({ organizationId: orgId });
  if (docCount >= org.settings.maxDocuments) {
    throw new ApiError(403, 'Maximum document limit reached for this organization');
  }

  // Create initial document record
  const doc = await Doc.create({
    name: file.originalname.replace('.pdf', ''),
    originalName: file.originalname,
    organizationId: orgId,
    uploadedBy: userId,
    fileSize: file.size,
    status: 'processing',
  });

  // Process asynchronously
  processPDF(doc._id.toString(), orgId, file.path).catch(console.error);

  return doc;
}

async function processPDF(docId: string, orgId: string, filePath: string) {
  try {
    const dataBuffer = fs.readFileSync(filePath);
    const pdfData = await pdfParse(dataBuffer);

    const text = pdfData.text;
    const chunks = chunkText(text, { maxTokens: 500, overlap: 50 });

    // Generate embeddings in batches
    const embeddings = await embeddingProvider.embedBatch(chunks);

    const chunkDocs = chunks.map((chunkText, i) => ({
      documentId: docId,
      organizationId: orgId,
      text: chunkText,
      embedding: embeddings[i],
      chunkIndex: i,
      metadata: { pageCount: pdfData.numpages },
    }));

    await DocumentChunk.insertMany(chunkDocs);

    await Doc.findByIdAndUpdate(docId, {
      status: 'ready',
      pageCount: pdfData.numpages,
      chunkCount: chunks.length,
    });
  } catch (error) {
    console.error('PDF Processing Error:', error);
    await Doc.findByIdAndUpdate(docId, { status: 'error' });
  } finally {
    // Clean up temp file
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  }
}

export async function getDocuments(orgId: string) {
  return Doc.find({ organizationId: orgId })
    .populate('uploadedBy', 'name email')
    .sort({ createdAt: -1 });
}

export async function deleteDocument(orgId: string, docId: string) {
  const doc = await Doc.findOne({ _id: docId, organizationId: orgId });
  if (!doc) throw new ApiError(404, 'Document not found');

  await DocumentChunk.deleteMany({ documentId: docId });
  await doc.deleteOne();
}

export async function askQuestion(orgId: string, question: string) {
  const org = await Organization.findById(orgId);
  const systemPrompt = org?.settings?.aiSystemPrompt;

  return ragService.askQuestion(question, systemPrompt, {
    organizationId: new mongoose.Types.ObjectId(orgId)
  });
}
