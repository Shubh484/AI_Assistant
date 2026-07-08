'use client';

import { useState, useEffect, useRef } from 'react';
import { getSocket } from '../lib/socket';
import api from '../lib/api';
import { MessageSquare, X, Send, User, Bot, Loader2, ArrowRight } from 'lucide-react';

interface ChatWidgetProps {
  orgId: string;
}

export default function ChatWidget({ orgId }: ChatWidgetProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<any[]>([]);
  const [input, setInput] = useState('');
  const [conversation, setConversation] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [customerId, setCustomerId] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const socket = getSocket();

  // Simple fingerprinter for guest customer
  useEffect(() => {
    let id = localStorage.getItem('nexus_customer_id');
    if (!id) {
      id = 'cust_' + Math.random().toString(36).substr(2, 9);
      localStorage.setItem('nexus_customer_id', id);
    }
    setCustomerId(id);
  }, []);

  useEffect(() => {
    if (isOpen && !conversation && customerId) {
      initChat();
    }
  }, [isOpen, customerId]);

  useEffect(() => {
    if (conversation) {
      socket.connect();
      socket.emit('join_conversation', conversation._id);

      socket.on('new_message', (msg: any) => {
        setMessages((prev) => [...prev, msg]);
      });

      return () => {
        socket.off('new_message');
      };
    }
  }, [conversation]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const initChat = async () => {
    setLoading(true);
    try {
      const { data } = await api.post('/chat/init', { orgId, customerId });
      setConversation(data.data.conversation);
      
      const history = await api.get(`/chat/${data.data.conversation._id}/messages`);
      setMessages(history.data.data.messages);
    } catch (error) {
      console.error('Failed to init chat', error);
    } finally {
      setLoading(false);
    }
  };

  const sendMessage = async () => {
    if (!input.trim() || !conversation) return;
    
    const content = input.trim();
    setInput('');
    
    try {
      await api.post(`/chat/${conversation._id}/messages`, {
        content,
        customerId,
      });
    } catch (error) {
      console.error('Failed to send message', error);
    }
  };

  const escalate = async () => {
    if (!conversation) return;
    try {
      await api.post(`/chat/${conversation._id}/escalate`, { reason: 'User requested human' });
    } catch (error) {
      console.error('Failed to escalate', error);
    }
  };

  return (
    <>
      {/* Floating Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-6 right-6 w-14 h-14 bg-gradient-to-r from-indigo-600 to-cyan-600 rounded-full flex items-center justify-center text-white shadow-lg shadow-indigo-500/20 hover:scale-105 transition-smooth z-50 glow"
      >
        {isOpen ? <X className="w-6 h-6" /> : <MessageSquare className="w-6 h-6" />}
      </button>

      {/* Chat Window */}
      {isOpen && (
        <div className="fixed bottom-24 right-6 w-96 h-[500px] max-h-[calc(100vh-120px)] bg-surface border border-border rounded-2xl shadow-2xl flex flex-col z-50 overflow-hidden animate-fade-in">
          {/* Header */}
          <div className="bg-gradient-to-r from-indigo-600 to-cyan-600 p-4 text-white flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
                <Bot className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="font-semibold">Support Assistant</h3>
                <p className="text-xs text-indigo-100">Usually replies instantly</p>
              </div>
            </div>
            <button onClick={() => setIsOpen(false)} className="text-indigo-100 hover:text-white transition-smooth">
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-background/50">
            {loading ? (
              <div className="flex justify-center items-center h-full">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
              </div>
            ) : (
              messages.map((msg, i) => {
                const isCustomer = msg.senderType === 'customer';
                return (
                  <div key={msg._id || i} className={`flex gap-3 max-w-[85%] ${isCustomer ? 'ml-auto flex-row-reverse' : ''}`}>
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${isCustomer ? 'bg-indigo-500' : 'bg-surface border border-border'}`}>
                      {isCustomer ? <User className="w-4 h-4 text-white" /> : <Bot className="w-4 h-4 text-cyan-400" />}
                    </div>
                    <div className={`p-3 rounded-2xl ${isCustomer ? 'bg-indigo-600 text-white rounded-tr-none' : 'glass text-foreground rounded-tl-none'}`}>
                      <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                    </div>
                  </div>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Escalate Banner */}
          {conversation?.status === 'bot' && !loading && (
            <div className="px-4 py-2 bg-indigo-500/10 border-t border-indigo-500/20 flex justify-between items-center text-xs">
              <span className="text-indigo-300">Need more help?</span>
              <button onClick={escalate} className="font-medium text-indigo-400 hover:text-indigo-300 flex items-center gap-1 transition-smooth">
                Talk to a human <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          )}

          {/* Input */}
          <div className="p-3 bg-surface border-t border-border flex items-center gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
              placeholder="Type your message..."
              className="flex-1 bg-background border border-border rounded-xl px-4 py-2 text-sm text-foreground focus:outline-none focus:border-primary transition-smooth"
              disabled={conversation?.status === 'closed'}
            />
            <button
              onClick={sendMessage}
              disabled={!input.trim() || conversation?.status === 'closed'}
              className="w-10 h-10 bg-primary text-white rounded-xl flex items-center justify-center disabled:opacity-50 hover:bg-primary-hover transition-smooth"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
