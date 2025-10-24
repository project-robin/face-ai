import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { AlertCircle, Loader, Users, Plus, RefreshCw } from 'lucide-react';
import { GroupCard } from './GroupCard';
import { GroupDetail } from './GroupDetail';
import { useAuth } from '../../../contexts/AuthContext';

interface Group {
  id: string;
  name: string;
  description: string;
  focus_area: string;
  is_private: boolean;
  member_count: number;
  created_by: string;
  created_at: string;
}

interface CommunityHubProps {
  userId: string;
}

export function CommunityHub({ userId }: CommunityHubProps) {
  const { session } = useAuth();
  const [groups, setGroups] = useState<Group[]>([]);
  const [selectedGroup, setSelectedGroup] = useState<Group | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [newGroup, setNewGroup] = useState({
    name: '',
    description: '',
    focusArea: 'general',
    isPrivate: false
  });

  useEffect(() => {
    fetchGroups();
  }, []);

  const fetchGroups = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch(
        `${import.meta.env.VITE_API_URL || 'http://localhost:3001'}/api/groups`
      );

      if (!response.ok) throw new Error('Failed to fetch groups');

      const data = await response.json();
      setGroups(data.groups || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load groups');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateGroup = async () => {
    if (!newGroup.name.trim()) return;

    try {
      setCreating(true);
      const token = session?.access_token;

      const response = await fetch(
        `${import.meta.env.VITE_API_URL || 'http://localhost:3001'}/api/groups`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            name: newGroup.name,
            description: newGroup.description,
            focusArea: newGroup.focusArea,
            isPrivate: newGroup.isPrivate
          })
        }
      );

      if (response.ok) {
        setNewGroup({ name: '', description: '', focusArea: 'general', isPrivate: false });
        fetchGroups();
      }
    } catch (err) {
      console.error('Failed to create group:', err);
    } finally {
      setCreating(false);
    }
  };

  const handleJoinGroup = async (groupId: string) => {
    try {
      const token = session?.access_token;

      const response = await fetch(
        `${import.meta.env.VITE_API_URL || 'http://localhost:3001'}/api/groups/${groupId}/join`,
        {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${token}` }
        }
      );

      if (response.ok) {
        fetchGroups(); // Refresh to update member counts
      }
    } catch (err) {
      console.error('Failed to join group:', err);
    }
  };

  if (selectedGroup) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
      >
        <div className="mb-6">
          <button
            onClick={() => setSelectedGroup(null)}
            className="text-sm text-neutral-600 hover:text-neutral-800 flex items-center gap-2"
          >
            ← Back to Groups
          </button>
        </div>
        <GroupDetail group={selectedGroup} userId={userId} onRefresh={fetchGroups} />
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="feature-card-glass p-6">
        <div className="flex items-center gap-3 mb-2">
          <Users className="w-6 h-6 text-black" />
          <h2 className="text-h2 font-normal text-black">Community Progress Circles</h2>
        </div>
        <p className="text-neutral-600">Connect with others on similar transformation journeys</p>
      </div>

      {/* Error State */}
      {error && (
        <div className="feature-card-glass p-4 flex items-start gap-3 border border-red-200 bg-red-50">
          <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-red-900">Error</p>
            <p className="text-sm text-red-700 mt-1">{error}</p>
          </div>
        </div>
      )}

      {/* Create Group Form */}
      <div className="feature-card-glass p-6">
        <h3 className="text-h3 font-normal text-black mb-4 flex items-center gap-2">
          <Plus className="w-5 h-5" />
          Create New Group
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <input
            type="text"
            placeholder="Group name"
            value={newGroup.name}
            onChange={(e) => setNewGroup({ ...newGroup, name: e.target.value })}
            className="p-3 border border-neutral-200 rounded-lg text-sm focus:outline-none focus:border-sage-400"
          />
          <select
            value={newGroup.focusArea}
            onChange={(e) => setNewGroup({ ...newGroup, focusArea: e.target.value })}
            className="p-3 border border-neutral-200 rounded-lg text-sm focus:outline-none focus:border-sage-400"
          >
            <option value="general">General</option>
            <option value="skincare">Skincare</option>
            <option value="anti-aging">Anti-Aging</option>
            <option value="acne">Acne Treatment</option>
            <option value="confidence">Confidence Building</option>
          </select>
        </div>

        <textarea
          placeholder="Group description (optional)"
          value={newGroup.description}
          onChange={(e) => setNewGroup({ ...newGroup, description: e.target.value })}
          className="w-full p-3 border border-neutral-200 rounded-lg text-sm resize-none focus:outline-none focus:border-sage-400 mt-3"
          rows={3}
        />

        <div className="flex items-center gap-3 mt-4">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={newGroup.isPrivate}
              onChange={(e) => setNewGroup({ ...newGroup, isPrivate: e.target.checked })}
              className="rounded border-neutral-300"
            />
            Private group (invite only)
          </label>
        </div>

        <button
          onClick={handleCreateGroup}
          disabled={creating || !newGroup.name.trim()}
          className="btn-glass py-3 px-6 mt-4 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
        >
          {creating ? (
            <>
              <Loader className="w-4 h-4 animate-spin" />
              Creating...
            </>
          ) : (
            <>
              <Plus className="w-4 h-4" />
              Create Group
            </>
          )}
        </button>
      </div>

      {/* Groups List */}
      <div className="feature-card-glass p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-h3 font-normal text-black">Available Groups</h3>
          <button
            onClick={fetchGroups}
            className="text-sm text-neutral-600 hover:text-neutral-800 flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            Refresh
          </button>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="flex items-center justify-center gap-3 py-8">
            <Loader className="w-5 h-5 animate-spin text-neutral-600" />
            <p className="text-neutral-600">Loading groups...</p>
          </div>
        )}

        {/* Groups Grid */}
        {!loading && groups.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {groups.map((group, idx) => (
              <GroupCard
                key={group.id}
                group={group}
                index={idx}
                onSelect={setSelectedGroup}
                onJoin={handleJoinGroup}
              />
            ))}
          </div>
        )}

        {/* Empty State */}
        {!loading && groups.length === 0 && !error && (
          <div className="text-center py-8">
            <Users className="w-12 h-12 text-neutral-300 mx-auto mb-4" />
            <p className="text-neutral-600">No groups available yet</p>
            <p className="text-sm text-neutral-500 mt-1">Be the first to create a community group!</p>
          </div>
        )}
      </div>
    </motion.div>
  );
}
