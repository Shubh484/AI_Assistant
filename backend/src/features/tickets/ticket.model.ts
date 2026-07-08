import mongoose, { Schema, Document, Types } from 'mongoose';

export interface ITicket extends Document {
  _id: Types.ObjectId;
  organizationId: Types.ObjectId;
  customerId: string;
  customerName?: string;
  customerEmail?: string;
  assignedTo?: Types.ObjectId;
  title: string;
  description: string;
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  source: 'chat' | 'email' | 'web';
  conversationId?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const ticketSchema = new Schema<ITicket>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    customerId: { type: String, required: true },
    customerName: { type: String },
    customerEmail: { type: String },
    assignedTo: { type: Schema.Types.ObjectId, ref: 'User' },
    title: { type: String, required: true },
    description: { type: String, required: true },
    status: { type: String, enum: ['open', 'in_progress', 'resolved', 'closed'], default: 'open' },
    priority: { type: String, enum: ['low', 'medium', 'high', 'urgent'], default: 'medium' },
    source: { type: String, enum: ['chat', 'email', 'web'], required: true },
    conversationId: { type: Schema.Types.ObjectId, ref: 'Conversation' },
  },
  { timestamps: true }
);

export const Ticket = mongoose.model<ITicket>('Ticket', ticketSchema);
