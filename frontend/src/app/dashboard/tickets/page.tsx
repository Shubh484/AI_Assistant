'use client';

import { useState, useEffect } from 'react';
import api from '../../../lib/api';
import { Ticket, ApiResponse, User } from '../../../types';
import toast from 'react-hot-toast';
import { Ticket as TicketIcon, Search, Filter, Loader2, AlertCircle, Clock, CheckCircle2, MessageSquare, Mail, Globe, User as UserIcon } from 'lucide-react';

export default function TicketsPage() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  const fetchTickets = async () => {
    try {
      const query = filter !== 'all' ? `?status=${filter}` : '';
      const { data } = await api.get<ApiResponse<{ tickets: Ticket[] }>>(`/tickets${query}`);
      setTickets(data.data.tickets);
    } catch (error) {
      toast.error('Failed to load tickets');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, [filter]);

  const handleStatusChange = async (ticketId: string, newStatus: string) => {
    try {
      await api.patch(`/tickets/${ticketId}`, { status: newStatus });
      toast.success('Ticket updated');
      fetchTickets();
    } catch (error) {
      toast.error('Failed to update ticket');
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent': return 'text-red-400 bg-red-500/10 border-red-500/20';
      case 'high': return 'text-amber-400 bg-amber-500/10 border-amber-500/20';
      case 'medium': return 'text-blue-400 bg-blue-500/10 border-blue-500/20';
      case 'low': return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20';
      default: return 'text-muted bg-surface-hover border-border';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'open': return <AlertCircle className="w-4 h-4 text-amber-400" />;
      case 'in_progress': return <Clock className="w-4 h-4 text-blue-400" />;
      case 'resolved': return <CheckCircle2 className="w-4 h-4 text-emerald-400" />;
      case 'closed': return <CheckCircle2 className="w-4 h-4 text-muted" />;
      default: return <AlertCircle className="w-4 h-4 text-muted" />;
    }
  };

  const getSourceIcon = (source: string) => {
    switch (source) {
      case 'chat': return <MessageSquare className="w-3.5 h-3.5" />;
      case 'email': return <Mail className="w-3.5 h-3.5" />;
      case 'web': return <Globe className="w-3.5 h-3.5" />;
      default: return <Globe className="w-3.5 h-3.5" />;
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Tickets</h1>
          <p className="text-muted text-sm mt-1">Manage customer issues and requests.</p>
        </div>
        
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
            <input 
              type="text" 
              placeholder="Search tickets..." 
              className="bg-surface border border-border rounded-xl pl-9 pr-4 py-2 text-sm text-foreground focus:outline-none focus:border-primary transition-smooth w-full sm:w-64"
            />
          </div>
          
          <select 
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="bg-surface border border-border rounded-xl px-4 py-2 text-sm text-foreground focus:outline-none focus:border-primary transition-smooth appearance-none cursor-pointer"
          >
            <option value="all">All Tickets</option>
            <option value="open">Open</option>
            <option value="in_progress">In Progress</option>
            <option value="resolved">Resolved</option>
            <option value="closed">Closed</option>
          </select>
        </div>
      </div>

      <div className="glass rounded-2xl overflow-hidden border border-border">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border bg-surface/50">
                <th className="px-6 py-4 text-xs font-semibold text-muted uppercase tracking-wider">Ticket</th>
                <th className="px-6 py-4 text-xs font-semibold text-muted uppercase tracking-wider">Status</th>
                <th className="px-6 py-4 text-xs font-semibold text-muted uppercase tracking-wider">Priority</th>
                <th className="px-6 py-4 text-xs font-semibold text-muted uppercase tracking-wider">Assignee</th>
                <th className="px-6 py-4 text-xs font-semibold text-muted uppercase tracking-wider">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center">
                    <Loader2 className="w-6 h-6 animate-spin text-primary mx-auto" />
                  </td>
                </tr>
              ) : tickets.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-muted">
                    <TicketIcon className="w-12 h-12 opacity-20 mx-auto mb-3" />
                    <p>No tickets found.</p>
                  </td>
                </tr>
              ) : (
                tickets.map((ticket) => (
                  <tr key={ticket._id} className="hover:bg-surface-hover/50 transition-smooth group cursor-pointer">
                    <td className="px-6 py-4">
                      <div className="flex items-start gap-3">
                        <div className="mt-1 flex-shrink-0 text-muted" title={`Source: ${ticket.source}`}>
                          {getSourceIcon(ticket.source)}
                        </div>
                        <div>
                          <div className="font-medium text-foreground group-hover:text-primary transition-smooth">
                            {ticket.title}
                          </div>
                          <div className="text-xs text-muted mt-1 truncate max-w-xs">
                            {ticket.customerName || `Customer ${ticket.customerId.substring(0,6)}`}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <select 
                        value={ticket.status}
                        onChange={(e) => handleStatusChange(ticket._id, e.target.value)}
                        className="bg-transparent border-none text-sm font-medium focus:outline-none cursor-pointer flex items-center gap-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <option value="open">Open</option>
                        <option value="in_progress">In Progress</option>
                        <option value="resolved">Resolved</option>
                        <option value="closed">Closed</option>
                      </select>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getPriorityColor(ticket.priority)}`}>
                        {ticket.priority.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {ticket.assignedTo ? (
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center text-xs text-primary font-medium">
                            {ticket.assignedTo.name.charAt(0)}
                          </div>
                          <span className="text-sm text-foreground">{ticket.assignedTo.name}</span>
                        </div>
                      ) : (
                        <span className="text-sm text-muted italic">Unassigned</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm text-muted">
                      {new Date(ticket.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
