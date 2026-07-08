export interface User {
  id: string;
  email: string;
  name: string;
  role: 'owner' | 'admin' | 'agent' | 'customer';
  organizationId?: string;
  teamIds: string[];
  avatar?: string;
  isActive: boolean;
  createdAt: string;
}

export interface Organization {
  _id: string;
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
}

export interface Team {
  _id: string;
  name: string;
  description?: string;
  organizationId: string;
  memberIds: User[];
  leadId?: User;
  isActive: boolean;
  createdAt: string;
}

export interface Document {
  _id: string;
  name: string;
  originalName: string;
  status: 'processing' | 'ready' | 'error';
  pageCount?: number;
  chunkCount?: number;
  fileSize: number;
  createdAt: string;
}

export interface Ticket {
  _id: string;
  customerId: string;
  customerName?: string;
  customerEmail?: string;
  title: string;
  description: string;
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  source: 'chat' | 'email' | 'web';
  assignedTo?: User;
  createdAt: string;
}

export interface AuthResponse {
  success: boolean;
  message: string;
  data: {
    user: User;
    accessToken: string;
    refreshToken: string;
  };
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}
