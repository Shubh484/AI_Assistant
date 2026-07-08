import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IOrganization extends Document {
  _id: Types.ObjectId;
  name: string;
  slug: string;
  logo?: string;
  settings: {
    aiSystemPrompt: string;
    maxDocuments: number;
    chatGreeting: string;
  };
  plan: 'free' | 'pro' | 'enterprise';
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const organizationSchema = new Schema<IOrganization>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    logo: { type: String },
    settings: {
      aiSystemPrompt: {
        type: String,
        default:
          'You are a helpful customer support assistant. Answer questions based on the provided context. If you cannot find the answer in the context, say so politely.',
      },
      maxDocuments: { type: Number, default: 50 },
      chatGreeting: {
        type: String,
        default: 'Hi! How can I help you today?',
      },
    },
    plan: {
      type: String,
      enum: ['free', 'pro', 'enterprise'],
      default: 'free',
    },
    isActive: { type: Boolean, default: true },
  },
  {
    timestamps: true,
  }
);

export const Organization = mongoose.model<IOrganization>('Organization', organizationSchema);
