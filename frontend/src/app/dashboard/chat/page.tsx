'use client';

import { useState, useEffect, useRef } from 'react';
import { useAppSelector } from '../../../store/hooks';
import api from '../../../lib/api';
import { getSocket } from '../../../lib/socket';
import { MessageSquare, User, Bot, Send, Search, Loader2 } from 'lucide-react';

export default function AgentChatPage() {
  const { user } = useAppSelector((state) => state.auth);
  const [conversations, setConversations] = useState<any[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const socket = getSocket();

  useEffect(() => {
    if (!user?.organizationId) return;

    fetchConversations();
    socket.connect();
    
    // Join Org room to listen for new conversations or escalations
    socket.emit('join_org', user.organizationId);

    socket.on('new_conversation', (conv: any) => {
      setConversations((prev) => [conv, ...prev]);
    });

    socket.on('conversation_escalated', (conv: any) => {
      setConversations((prev) => 
        prev.map(c => c._id === (conv._id || conv) ? { ...c, status: 'human' } : c)
      );
    });

    socket.on('conversation_updated', (convId: string) => {
      // Could re-fetch order or bump to top
    });

    return () => {
      socket.off('new_conversation');
      socket.off('conversation_escalated');
      socket.off('conversation_updated');
    };
  }, [user]);

  useEffect(() => {
    if (activeConvId) {
      fetchMessages(activeConvId);
      socket.emit('join_conversation', activeConvId);

      socket.on('new_message', (msg: any) => {
        setMessages((prev) => [...prev, msg]);
      });

      return () => {
        socket.off('new_message');
      };
    }
  }, [activeConvId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const fetchConversations = async () => {
    try {
      const { data } = await api.get('/chat/agent/active');
      setConversations(data.data.conversations);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const fetchMessages = async (convId: string) => {
    try {
      const { data } = await api.get(`/chat/${convId}/messages`);
      setMessages(data.data.messages);
    } catch (error) {
      console.error(error);
    }
  };

  const sendMessage = async () => {
    if (!input.trim() || !activeConvId) return;
    const content = input.trim();
    setInput('');
    try {
      await api.post(`/chat/agent/${activeConvId}/agent-message`, { content });
    } catch (error) {
      console.error(error);
    }
  };

  const activeConv = conversations.find(c => c._id === activeConvId);

  return (
    <div className="h-[calc(100vh-120px)] flex bg-background animate-fade-in border border-border rounded-2xl overflow-hidden">
      {/* Sidebar - Conversations List */}
      <div className="w-80 border-r border-border bg-surface flex flex-col">
        <div className="p-4 border-b border-border">
          <h2 className="text-lg font-semibold text-foreground">Active Chats</h2>
          <div className="relative mt-3">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
            <input 
              type="text" 
              placeholder="Search conversations..." 
              className="w-full bg-background border border-border rounded-lg pl-9 pr-3 py-2 text-sm text-foreground focus:outline-none focus:border-primary transition-smooth"
            />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex justify-center p-8">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </div>
          ) : conversations.length === 0 ? (
            <div className="p-8 text-center text-muted text-sm">
              No active conversations.
            </div>
          ) : (
            conversations.map((conv) => (
              <button
                key={conv._id}
                onClick={() => setActiveConvId(conv._id)}
                className={`w-full text-left p-4 border-b border-border hover:bg-surface-hover transition-smooth flex flex-col gap-2 ${activeConvId === conv._id ? 'bg-primary/10 border-l-2 border-l-primary' : ''}`}
              >
                <div className="flex justify-between items-center w-full">
                  <span className="font-medium text-foreground truncate">
                    {conv.customerName || `Guest ${conv.customerId.substring(0, 4)}`}
                  </span>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${conv.status === 'bot' ? 'bg-cyan-500/20 text-cyan-400' : 'bg-indigo-500/20 text-indigo-400'}`}>
                    {conv.status}
                  </span>
                </div>
                <div className="text-xs text-muted truncate">
                  ID: {conv.customerId}
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col bg-background relative">
        {activeConvId ? (
          <>
            {/* Header */}
            <div className="h-16 border-b border-border bg-surface px-6 flex items-center justify-between z-10">
              <div>
                <h3 className="font-semibold text-foreground">
                  {activeConv?.customerName || `Guest ${activeConv?.customerId.substring(0, 4)}`}
                </h3>
                <p className="text-xs text-muted">
                  Status: <span className={activeConv?.status === 'bot' ? 'text-cyan-400' : 'text-indigo-400'}>{activeConv?.status}</span>
                </p>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {messages.map((msg, i) => {
                const isAgent = msg.senderType === 'agent';
                const isBot = msg.senderType === 'bot';
                
                return (
                  <div key={msg._id || i} className={`flex gap-4 max-w-[80%] ${isAgent ? 'ml-auto flex-row-reverse' : ''}`}>
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${isAgent ? 'bg-primary' : isBot ? 'bg-cyan-500/20 border border-cyan-500/30' : 'bg-surface border border-border'}`}>
                      {isAgent ? <User className="w-5 h-5 text-white" /> : isBot ? <Bot className="w-5 h-5 text-cyan-400" /> : <User className="w-5 h-5 text-muted" />}
                    </div>
                    <div className={`p-4 rounded-2xl ${isAgent ? 'bg-primary text-white rounded-tr-none' : isBot ? 'glass text-foreground rounded-tl-none border-cyan-500/20' : 'glass text-foreground rounded-tl-none'}`}>
                      <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                      {msg.sources && msg.sources.length > 0 && (
                        <div className="mt-3 pt-3 border-t border-white/10 text-xs opacity-70">
                          {msg.sources.length} sources cited.
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Input area */}
            <div className="p-4 bg-surface border-t border-border">
              {activeConv?.status === 'bot' && (
                <div className="mb-3 px-4 py-2 bg-amber-500/10 border border-amber-500/20 rounded-lg text-amber-400 text-xs flex items-center justify-between">
                  <span>The AI is currently handling this conversation. You can take over by sending a message.</span>
                </div>
              )}
              <div className="flex items-center gap-3">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
                  placeholder="Type a message to the customer..."
                  className="flex-1 bg-background border border-border rounded-xl px-4 py-3 text-sm text-foreground focus:outline-none focus:border-primary transition-smooth"
                />
                <button
                  onClick={sendMessage}
                  disabled={!input.trim()}
                  className="w-12 h-12 bg-primary text-white rounded-xl flex items-center justify-center hover:bg-primary-hover disabled:opacity-50 transition-smooth glow"
                >
                  <Send className="w-5 h-5" />
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-muted">
            <MessageSquare className="w-16 h-16 opacity-20 mb-4" />
            <p>Select a conversation to start chatting</p>
          </div>
        )}
      </div>
    </div>
  );
}
