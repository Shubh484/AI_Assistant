'use client';

import { useState, useEffect } from 'react';
import { useAppSelector } from '../../store/hooks';
import api from '../../lib/api';
import {
  MessageSquare,
  FileText,
  Ticket,
  Bot,
  TrendingUp,
  Zap,
  Clock,
  Users
} from 'lucide-react';
import Link from 'next/link';
import { ApiResponse } from '../../types';

export default function DashboardPage() {
  const { user } = useAppSelector((state) => state.auth);
  const [stats, setStats] = useState({
    totalConversations: 0,
    totalDocuments: 0,
    openTickets: 0,
    aiResolutionRate: '0%',
  });

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const { data } = await api.get<ApiResponse<{ stats: typeof stats }>>('/analytics/overview');
        setStats(data.data.stats);
      } catch (error) {
        console.error('Failed to fetch dashboard stats', error);
      }
    };
    
    if (user?.organizationId) {
      fetchStats();
    }
  }, [user]);

  const statCards = [
    {
      label: 'Total Conversations',
      value: stats.totalConversations.toString(),
      change: '+0%', // Mock
      icon: MessageSquare,
      color: 'from-indigo-500 to-indigo-600',
    },
    {
      label: 'Documents Uploaded',
      value: stats.totalDocuments.toString(),
      change: 'Ready',
      icon: FileText,
      color: 'from-cyan-500 to-cyan-600',
    },
    {
      label: 'Open Tickets',
      value: stats.openTickets.toString(),
      change: 'Needs attention',
      icon: Ticket,
      color: 'from-amber-500 to-amber-600',
    },
    {
      label: 'AI Resolutions',
      value: stats.aiResolutionRate,
      change: 'vs Human',
      icon: Bot,
      color: 'from-emerald-500 to-emerald-600',
    },
  ];

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-foreground">
          Welcome back, <span className="gradient-text">{user?.name?.split(' ')[0]}</span>
        </h1>
        <p className="text-muted mt-1">Here&apos;s what&apos;s happening with your support platform today.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {statCards.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="glass rounded-2xl p-5 hover:border-primary/20 transition-smooth group"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-muted">{stat.label}</p>
                  <p className="text-3xl font-bold text-foreground mt-2">{stat.value}</p>
                </div>
                <div
                  className={`w-10 h-10 rounded-xl bg-gradient-to-br ${stat.color} flex items-center justify-center opacity-80 group-hover:opacity-100 transition-smooth`}
                >
                  <Icon className="w-5 h-5 text-white" />
                </div>
              </div>
              <div className="mt-3 flex items-center gap-1">
                <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-xs text-muted">{stat.change}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="text-lg font-semibold text-foreground mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            {
              title: 'Upload Documents',
              description: 'Train your AI with PDFs',
              icon: FileText,
              href: '/dashboard/documents',
              gradient: 'from-indigo-600/10 to-cyan-600/10',
              border: 'border-indigo-500/20',
            },
            {
              title: 'View Live Chat',
              description: 'Monitor active conversations',
              icon: Zap,
              href: '/dashboard/chat',
              gradient: 'from-emerald-600/10 to-teal-600/10',
              border: 'border-emerald-500/20',
            },
            {
              title: 'Manage Teams',
              description: 'Invite and organize agents',
              icon: Users,
              href: '/dashboard/teams',
              gradient: 'from-amber-600/10 to-orange-600/10',
              border: 'border-amber-500/20',
            },
          ].map((action) => {
            const Icon = action.icon;
            return (
              <Link
                key={action.title}
                href={action.href}
                className={`rounded-2xl p-5 bg-gradient-to-br ${action.gradient} border ${action.border} hover:scale-[1.02] transition-smooth group block`}
              >
                <Icon className="w-8 h-8 text-foreground/70 mb-3 group-hover:text-foreground transition-smooth" />
                <h3 className="font-semibold text-foreground">{action.title}</h3>
                <p className="text-sm text-muted mt-1">{action.description}</p>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Recent Activity Placeholder */}
      <div>
        <h2 className="text-lg font-semibold text-foreground mb-4">Recent Activity</h2>
        <div className="glass rounded-2xl p-8 text-center">
          <Clock className="w-12 h-12 text-muted/30 mx-auto mb-3" />
          <p className="text-muted">Activity feed is active.</p>
          <p className="text-sm text-muted/70 mt-1">
            Data is currently updating in real-time.
          </p>
        </div>
      </div>
    </div>
  );
}
