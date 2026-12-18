import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  Copy,
  Edit3,
  Layers,
  Play,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  GameProfile,
  GcProfile,
  JavaRuntime,
  LoaderType,
  MinecraftTarget,
} from '../types/launcher';

interface ProfilesViewProps {
  profiles: GameProfile[];
  activeProfileId: string;
  targets: MinecraftTarget[];
  javaRuntimes: JavaRuntime[];
  onSelectProfile: (id: string) => void;
  onLaunchProfile: (id: string) => void;
  onSaveProfile: (profile: GameProfile) => void;
  onDuplicateProfile: (id: string) => void;
  onDeleteProfile: (id: string) => void;
  onOpenModsForProfile: (id: string) => void;
}

const RESOLUTIONS = ['1280 × 720', '1600 × 900', '1920 × 1080', '2560 × 1440', '3840 × 2160'];

export const ProfilesView: React.FC<ProfilesViewProps> = ({
  profiles,
  activeProfileId,
  targets,
  javaRuntimes,
  onSelectProfile,
  onLaunchProfile,
  onSaveProfile,
  onDuplicateProfile,
  onDeleteProfile,
  onOpenModsForProfile,
}) => {
  const [search, setSearch] = useState('');
  const [loaderFilter, setLoaderFilter] = useState<'All' | LoaderType>('All');
  const [editingProfile, setEditingProfile] = useState<GameProfile | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  const filtered = useMemo(() => {
    return profiles.filter((p) => {
      const matchesLoader = loaderFilter === 'All' || p.loader === loaderFilter;
      const matchesQuery =
        !search.trim() ||
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        p.version.toLowerCase().includes(search.toLowerCase()) ||
        p.loader.toLowerCase().includes(search.toLowerCase());
      return matchesLoader && matchesQuery;
    });
  }, [profiles, loaderFilter, search]);

  const openCreateModal = () => {
    const defaultTarget = targets[0];
    setIsCreating(true);
    setEditingProfile({
      id: `profile-${Date.now()}`,
      name: `Street Client ${defaultTarget.version}`,
      version: defaultTarget.version,
      loader: 'StreetClient',
      ramGb: 6,
      javaId: defaultTarget.javaId,
      gcProfile: defaultTarget.gcProfile,
      resolution: '1920 × 1080',
      jvmArgs: '-XX:+UseZGC -XX:+ZGenerational -XX:+AlwaysPreTouch',
      lastPlayed: 'Never',
      playtimeHours: 0,
      modIds: ['mod-fps', 'mod-keystrokes', 'mod-togglesprint'],
      serverAddress: 'play.streetsmp.net',
    });
  };

  const openEditModal = (profile: GameProfile) => {
    setIsCreating(false);
    setEditingProfile({ ...profile });
  };

  const handleVersionChange = (version: string) => {
    if (!editingProfile) return;
    const match = targets.find((t) => t.version === version);
    setEditingProfile({
      ...editingProfile,
      version,
      javaId: match ? match.javaId : editingProfile.javaId,
      gcProfile: match ? match.gcProfile : editingProfile.gcProfile,
      jvmArgs:
        match?.gcProfile === 'Generational ZGC'
          ? '-XX:+UseZGC -XX:+ZGenerational -XX:+AlwaysPreTouch'
          : '-XX:+UseG1GC -XX:MaxGCPauseMillis=20',
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProfile || !editingProfile.name.trim()) return;
    onSaveProfile({ ...editingProfile, name: editingProfile.name.trim() });
    setEditingProfile(null);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
      className="flex-1 overflow-y-auto px-6 sm:px-10 pt-4 pb-12"
    >
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-white/8">
          <div>
            <h1
              className="text-3xl font-extrabold tracking-tight text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Game Profiles
            </h1>
            <p className="text-sm text-zinc-400 mt-1">
              Manage isolated Windows instances, Minecraft targets, Auto-Java runtimes, and memory profiles.
            </p>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="h-10 px-4 rounded-xl bg-white hover:bg-zinc-200 text-zinc-950 text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>New profile</span>
          </button>
        </div>

        {/* Search & Loader Filter Bar */}
        <div className="mt-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search profiles or versions..."
              className="w-full h-10 pl-10 pr-4 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-white/30 transition-colors"
            />
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-white/[0.04] border border-white/8 self-start">
            {(['All', 'StreetClient', 'Fabric', 'Vanilla'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setLoaderFilter(tab)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  loaderFilter === tab
                    ? 'bg-white/14 text-white'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {/* Profile List */}
        {filtered.length === 0 ? (
          <div className="mt-10 py-14 text-center rounded-2xl border border-white/8 bg-white/[0.02]">
            <p className="text-sm text-zinc-400">No profiles match your filter.</p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setLoaderFilter('All');
              }}
              className="mt-3 h-9 px-4 rounded-lg bg-white/10 hover:bg-white/16 text-xs font-medium text-white transition-colors"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="mt-6 divide-y divide-white/[0.08] border-t border-b border-white/[0.08]">
            {filtered.map((profile) => {
              const isSelected = profile.id === activeProfileId;
              const javaRt = javaRuntimes.find((j) => j.id === profile.javaId);
              return (
                <div
                  key={profile.id}
                  onClick={() => onSelectProfile(profile.id)}
                  className={`py-4 px-4 -mx-4 rounded-xl flex flex-col lg:flex-row lg:items-center justify-between gap-4 cursor-pointer transition-colors ${
                    isSelected ? 'bg-white/[0.06]' : 'hover:bg-white/[0.03]'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h3 className="text-base font-bold text-white truncate">
                        {profile.name}
                      </h3>
                      {isSelected && (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400">
                          <Check className="w-3.5 h-3.5" />
                          <span>Active</span>
                        </span>
                      )}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-zinc-400 tabular-nums">
                      <span className="font-mono text-zinc-200">Minecraft {profile.version}</span>
                      <span className="text-zinc-600">·</span>
                      <span>{profile.loader}</span>
                      <span className="text-zinc-600">·</span>
                      <span>Java {javaRt?.major ?? 25} ({profile.gcProfile})</span>
                      <span className="text-zinc-600">·</span>
                      <span>{profile.ramGb} GB RAM</span>
                      <span className="text-zinc-600">·</span>
                      <span>{profile.modIds.length} mods</span>
                      <span className="text-zinc-600">·</span>
                      <span>Last played {profile.lastPlayed}</span>
                    </div>
                  </div>

                  <div
                    className="flex items-center gap-2 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => onOpenModsForProfile(profile.id)}
                      className="h-9 px-3 rounded-lg bg-white/[0.05] hover:bg-white/[0.11] text-xs font-medium text-zinc-200 flex items-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      <Layers className="w-3.5 h-3.5 text-zinc-400" />
                      <span>Mods</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(profile)}
                      title="Edit profile"
                      className="h-9 w-9 rounded-lg bg-white/[0.05] hover:bg-white/[0.11] text-zinc-300 hover:text-white flex items-center justify-center transition-colors"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDuplicateProfile(profile.id)}
                      title="Duplicate profile"
                      className="h-9 w-9 rounded-lg bg-white/[0.05] hover:bg-white/[0.11] text-zinc-300 hover:text-white flex items-center justify-center transition-colors"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={profiles.length <= 1}
                      onClick={() => onDeleteProfile(profile.id)}
                      title={profiles.length <= 1 ? 'Keep at least one profile' : 'Delete profile'}
                      className="h-9 w-9 rounded-lg bg-white/[0.05] hover:bg-red-500/20 text-zinc-400 hover:text-red-400 disabled:opacity-35 flex items-center justify-center transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onLaunchProfile(profile.id)}
                      className="h-9 px-4 rounded-lg bg-white hover:bg-zinc-200 text-zinc-950 text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      <Play className="w-3 h-3 fill-current" />
                      <span>Launch</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Create / Edit Profile Modal */}
      <AnimatePresence>
        {editingProfile && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setEditingProfile(null)}
              className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            />
            <motion.form
              onSubmit={handleSubmit}
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="relative w-full max-w-lg rounded-2xl bg-[#111114] border border-white/12 shadow-[0_24px_70px_rgba(0,0,0,0.8)] overflow-hidden"
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-white/8">
                <h2
                  className="text-base font-bold text-white"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {isCreating ? 'Create New Profile' : 'Edit Profile'}
                </h2>
                <button
                  type="button"
                  onClick={() => setEditingProfile(null)}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/10"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
                <div>
                  <label className="block text-xs text-zinc-400 mb-1.5">Profile Name</label>
                  <input
                    type="text"
                    required
                    value={editingProfile.name}
                    onChange={(e) =>
                      setEditingProfile({ ...editingProfile, name: e.target.value })
                    }
                    className="w-full h-10 px-3.5 rounded-xl bg-[#18181c] border border-white/12 text-sm text-white focus:outline-none focus:border-white/30"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1.5">
                      Minecraft Target
                    </label>
                    <select
                      value={editingProfile.version}
                      onChange={(e) => handleVersionChange(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl bg-[#18181c] border border-white/12 text-sm font-mono text-white focus:outline-none focus:border-white/30"
                    >
                      {targets.map((t) => (
                        <option key={t.id} value={t.version} className="bg-[#111114]">
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs text-zinc-400 mb-1.5">Client Loader</label>
                    <select
                      value={editingProfile.loader}
                      onChange={(e) =>
                        setEditingProfile({
                          ...editingProfile,
                          loader: e.target.value as LoaderType,
                        })
                      }
                      className="w-full h-10 px-3 rounded-xl bg-[#18181c] border border-white/12 text-sm text-white focus:outline-none focus:border-white/30"
                    >
                      <option value="StreetClient" className="bg-[#111114]">
                        StreetClient
                      </option>
                      <option value="Fabric" className="bg-[#111114]">
                        Fabric
                      </option>
                      <option value="Vanilla" className="bg-[#111114]">
                        Vanilla
                      </option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1.5">
                      Auto-Java Runtime
                    </label>
                    <select
                      value={editingProfile.javaId}
                      onChange={(e) =>
                        setEditingProfile({ ...editingProfile, javaId: e.target.value })
                      }
                      className="w-full h-10 px-3 rounded-xl bg-[#18181c] border border-white/12 text-sm text-white focus:outline-none focus:border-white/30"
                    >
                      {javaRuntimes.map((j) => (
                        <option key={j.id} value={j.id} className="bg-[#111114]">
                          {j.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs text-zinc-400 mb-1.5">GC Profile</label>
                    <select
                      value={editingProfile.gcProfile}
                      onChange={(e) =>
                        setEditingProfile({
                          ...editingProfile,
                          gcProfile: e.target.value as GcProfile,
                        })
                      }
                      className="w-full h-10 px-3 rounded-xl bg-[#18181c] border border-white/12 text-sm text-white focus:outline-none focus:border-white/30"
                    >
                      <option value="Generational ZGC" className="bg-[#111114]">
                        Generational ZGC
                      </option>
                      <option value="Low-pause G1GC" className="bg-[#111114]">
                        Low-pause G1GC
                      </option>
                    </select>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span className="text-zinc-400">Allocated Memory (RAM)</span>
                    <span className="font-mono font-semibold text-white tabular-nums">
                      {editingProfile.ramGb} GB
                    </span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={16}
                    step={1}
                    value={editingProfile.ramGb}
                    onChange={(e) =>
                      setEditingProfile({ ...editingProfile, ramGb: Number(e.target.value) })
                    }
                    className="w-full street-slider"
                  />
                </div>

                <div>
                  <label className="block text-xs text-zinc-400 mb-1.5">Window Resolution</label>
                  <select
                    value={editingProfile.resolution}
                    onChange={(e) =>
                      setEditingProfile({ ...editingProfile, resolution: e.target.value })
                    }
                    className="w-full h-10 px-3 rounded-xl bg-[#18181c] border border-white/12 text-sm font-mono text-white focus:outline-none focus:border-white/30"
                  >
                    {RESOLUTIONS.map((res) => (
                      <option key={res} value={res} className="bg-[#111114]">
                        {res}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-zinc-400 mb-1.5">JVM Arguments</label>
                  <input
                    type="text"
                    value={editingProfile.jvmArgs}
                    onChange={(e) =>
                      setEditingProfile({ ...editingProfile, jvmArgs: e.target.value })
                    }
                    className="w-full h-10 px-3.5 rounded-xl bg-[#18181c] border border-white/12 text-xs font-mono text-zinc-200 focus:outline-none focus:border-white/30"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 px-6 py-4 border-t border-white/8 bg-black/20">
                <button
                  type="button"
                  onClick={() => setEditingProfile(null)}
                  className="h-9 px-4 rounded-xl bg-white/6 hover:bg-white/12 text-xs font-medium text-zinc-300 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-9 px-5 rounded-xl bg-white hover:bg-zinc-200 text-xs font-semibold text-zinc-950 transition-colors"
                >
                  {isCreating ? 'Create Profile' : 'Save Changes'}
                </button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
