import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IDocument extends Document {
  _id: Types.ObjectId;
  name: string;
  originalName: string;
  organizationId: Types.ObjectId;
  uploadedBy: Types.ObjectId;
  status: 'processing' | 'ready' | 'error';
  pageCount?: number;
  chunkCount?: number;
  fileSize: number;
  createdAt: Date;
  updatedAt: Date;
}

const documentSchema = new Schema<IDocument>(
  {
    name: { type: String, required: true },
    originalName: { type: String, required: true },
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    uploadedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    status: { type: String, enum: ['processing', 'ready', 'error'], default: 'processing' },
    pageCount: { type: Number },
    chunkCount: { type: Number },
    fileSize: { type: Number, required: true },
  },
  { timestamps: true }
);

export const Doc = mongoose.model<IDocument>('Document', documentSchema);

export interface IDocumentChunk extends Document {
  _id: Types.ObjectId;
  documentId: Types.ObjectId;
  organizationId: Types.ObjectId;
  text: string;
  embedding: number[];
  chunkIndex: number;
  metadata?: any;
  createdAt: Date;
}

const documentChunkSchema = new Schema<IDocumentChunk>(
  {
    documentId: { type: Schema.Types.ObjectId, ref: 'Document', required: true, index: true },
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    text: { type: String, required: true },
    embedding: {
      type: [Number],
      required: true,
      // Note: MongoDB Atlas requires creating a vector search index manually or via Atlas API
      // The index should be named 'vector_index' and index the 'embedding' field.
    },
    chunkIndex: { type: Number, required: true },
    metadata: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
);

export const DocumentChunk = mongoose.model<IDocumentChunk>('DocumentChunk', documentChunkSchema);
