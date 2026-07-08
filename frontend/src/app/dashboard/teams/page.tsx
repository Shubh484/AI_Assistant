'use client';

import { useState, useEffect, FormEvent } from 'react';
import { useAppSelector } from '../../../store/hooks';
import api from '../../../lib/api';
import { Team, User, ApiResponse } from '../../../types';
import toast from 'react-hot-toast';
import { Users, Plus, Loader2, MoreVertical, Shield, UserMinus, UserPlus } from 'lucide-react';

export default function TeamsPage() {
  const { user } = useAppSelector((state) => state.auth);
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newTeamName, setNewTeamName] = useState('');
  const [newTeamDesc, setNewTeamDesc] = useState('');
  const [creating, setCreating] = useState(false);

  const fetchTeams = async () => {
    try {
      const { data } = await api.get<ApiResponse<{ teams: Team[] }>>('/teams');
      setTeams(data.data.teams);
    } catch (error) {
      toast.error('Failed to load teams');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTeams();
  }, []);

  const handleCreateTeam = async (e: FormEvent) => {
    e.preventDefault();
    if (!newTeamName.trim()) return;
    
    setCreating(true);
    try {
      await api.post('/teams', { name: newTeamName, description: newTeamDesc });
      toast.success('Team created successfully');
      setIsCreateModalOpen(false);
      setNewTeamName('');
      setNewTeamDesc('');
      fetchTeams();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to create team');
    } finally {
      setCreating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Teams</h1>
          <p className="text-muted text-sm mt-1">Manage your support teams and agents.</p>
        </div>
        {user?.role === 'owner' || user?.role === 'admin' ? (
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="flex items-center gap-2 bg-primary hover:bg-primary-hover text-white px-4 py-2 rounded-xl text-sm font-medium transition-smooth glow"
          >
            <Plus className="w-4 h-4" />
            Create Team
          </button>
        ) : null}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {teams.map((team) => (
          <div key={team._id} className="glass rounded-2xl p-6 hover:border-primary/20 transition-smooth group flex flex-col h-full">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500/20 to-cyan-500/20 flex items-center justify-center">
                  <Users className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold text-foreground text-lg">{team.name}</h3>
                  <p className="text-xs text-muted">{team.memberIds.length} members</p>
                </div>
              </div>
              <button className="text-muted hover:text-foreground p-1 transition-smooth">
                <MoreVertical className="w-5 h-5" />
              </button>
            </div>
            
            <p className="text-sm text-muted mb-6 flex-grow">
              {team.description || 'No description provided.'}
            </p>

            <div className="pt-4 border-t border-border flex items-center justify-between">
              <div className="flex -space-x-2 overflow-hidden">
                {team.memberIds.slice(0, 5).map((member, i) => (
                  <div key={member.id || i} className="inline-block h-8 w-8 rounded-full bg-surface border-2 border-background flex items-center justify-center text-xs font-medium text-foreground">
                    {member.name.charAt(0)}
                  </div>
                ))}
                {team.memberIds.length > 5 && (
                  <div className="inline-block h-8 w-8 rounded-full bg-surface-hover border-2 border-background flex items-center justify-center text-xs font-medium text-muted">
                    +{team.memberIds.length - 5}
                  </div>
                )}
              </div>
              <button className="text-xs font-medium text-primary hover:text-primary-hover transition-smooth flex items-center gap-1">
                Manage
              </button>
            </div>
          </div>
        ))}

        {teams.length === 0 && (
          <div className="col-span-full glass rounded-2xl p-12 text-center">
            <Users className="w-12 h-12 text-muted/30 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-foreground mb-1">No teams yet</h3>
            <p className="text-muted text-sm mb-6">Create your first team to organize your support agents.</p>
            {user?.role === 'owner' || user?.role === 'admin' ? (
              <button
                onClick={() => setIsCreateModalOpen(true)}
                className="inline-flex items-center gap-2 bg-primary hover:bg-primary-hover text-white px-4 py-2 rounded-xl text-sm font-medium transition-smooth glow"
              >
                <Plus className="w-4 h-4" />
                Create Team
              </button>
            ) : null}
          </div>
        )}
      </div>

      {/* Create Team Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-background/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-surface border border-border rounded-2xl p-6 w-full max-w-md shadow-2xl relative">
            <h2 className="text-xl font-bold text-foreground mb-4">Create New Team</h2>
            <form onSubmit={handleCreateTeam} className="space-y-4">
              <div>
                <label htmlFor="teamName" className="block text-sm font-medium text-foreground mb-1">
                  Team Name
                </label>
                <input
                  id="teamName"
                  type="text"
                  value={newTeamName}
                  onChange={(e) => setNewTeamName(e.target.value)}
                  placeholder="e.g. Technical Support"
                  required
                  className="w-full px-4 py-2 bg-background border border-border rounded-xl text-foreground placeholder-muted/50 focus:outline-none focus:ring-2 focus:ring-primary/50 transition-smooth"
                />
              </div>
              <div>
                <label htmlFor="teamDesc" className="block text-sm font-medium text-foreground mb-1">
                  Description <span className="text-muted text-xs">(optional)</span>
                </label>
                <textarea
                  id="teamDesc"
                  value={newTeamDesc}
                  onChange={(e) => setNewTeamDesc(e.target.value)}
                  placeholder="What does this team handle?"
                  rows={3}
                  className="w-full px-4 py-2 bg-background border border-border rounded-xl text-foreground placeholder-muted/50 focus:outline-none focus:ring-2 focus:ring-primary/50 transition-smooth resize-none"
                />
              </div>
              <div className="flex gap-3 justify-end mt-6">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-sm font-medium text-muted hover:text-foreground hover:bg-surface-hover transition-smooth"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-4 py-2 rounded-xl text-sm font-medium bg-primary text-white hover:bg-primary-hover disabled:opacity-50 flex items-center gap-2 transition-smooth glow"
                >
                  {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  Create Team
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
