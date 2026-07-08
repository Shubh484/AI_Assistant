import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IConversation extends Document {
  _id: Types.ObjectId;
  organizationId: Types.ObjectId;
  customerId: string; // Could be an email, UUID, or guest fingerprint
  customerName?: string;
  agentId?: Types.ObjectId;
  status: 'bot' | 'human' | 'closed';
  metadata?: any;
  createdAt: Date;
  updatedAt: Date;
}

const conversationSchema = new Schema<IConversation>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    customerId: { type: String, required: true, index: true },
    customerName: { type: String },
    agentId: { type: Schema.Types.ObjectId, ref: 'User' },
    status: { type: String, enum: ['bot', 'human', 'closed'], default: 'bot' },
    metadata: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
);

export const Conversation = mongoose.model<IConversation>('Conversation', conversationSchema);

export interface IMessage extends Document {
  _id: Types.ObjectId;
  conversationId: Types.ObjectId;
  senderType: 'customer' | 'bot' | 'agent';
  senderId?: string; // If agent, the agent's ObjectId string. If customer, the customerId.
  content: string;
  sources?: any[]; // References to retrieved chunks if it's a bot response
  createdAt: Date;
}

const messageSchema = new Schema<IMessage>(
  {
    conversationId: { type: Schema.Types.ObjectId, ref: 'Conversation', required: true, index: true },
    senderType: { type: String, enum: ['customer', 'bot', 'agent'], required: true },
    senderId: { type: String },
    content: { type: String, required: true },
    sources: { type: [Schema.Types.Mixed] },
  },
  { timestamps: true }
);

export const Message = mongoose.model<IMessage>('Message', messageSchema);
