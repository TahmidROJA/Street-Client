import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Search, Zap } from 'lucide-react';
import { GameProfile, ModItem } from '../types/launcher';

interface ModsViewProps {
  mods: ModItem[];
  profiles: GameProfile[];
  activeProfile: GameProfile;
  onSelectProfile: (id: string) => void;
  onToggleMod: (profileId: string, modId: string) => void;
  onApplyPreset: (profileId: string, modIds: string[], label: string) => void;
}

const CATEGORIES = ['All', 'Performance', 'PvP & HUD', 'Visuals', 'Utility'] as const;

export const ModsView: React.FC<ModsViewProps> = ({
  mods,
  profiles,
  activeProfile,
  onSelectProfile,
  onToggleMod,
  onApplyPreset,
}) => {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('All');

  const filtered = useMemo(() => {
    return mods.filter((m) => {
      const catOk = category === 'All' || m.category === category;
      const qOk =
        !search.trim() ||
        m.name.toLowerCase().includes(search.toLowerCase()) ||
        m.description.toLowerCase().includes(search.toLowerCase()) ||
        m.author.toLowerCase().includes(search.toLowerCase());
      return catOk && qOk;
    });
  }, [mods, category, search]);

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
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-white/8">
          <div>
            <h1
              className="text-3xl font-extrabold tracking-tight text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Mods &amp; Client Modules
            </h1>
            <p className="text-sm text-zinc-400 mt-1">
              Toggle Street Client built-in PvP/FPS modules or sync verified Fabric mods for your selected profile.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Target profile for mods"
              value={activeProfile.id}
              onChange={(e) => onSelectProfile(e.target.value)}
              className="h-10 px-3.5 rounded-xl bg-white/[0.06] border border-white/12 text-xs font-medium text-white focus:outline-none focus:border-white/30"
            >
              {profiles.map((p) => (
                <option key={p.id} value={p.id} className="bg-[#111114]">
                  {p.name} ({p.version})
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() =>
                onApplyPreset(
                  activeProfile.id,
                  ['mod-fps', 'mod-sodium', 'mod-lithium', 'mod-keystrokes', 'mod-togglesprint'],
                  'Max FPS + PvP'
                )
              }
              className="h-10 px-3.5 rounded-xl bg-white hover:bg-zinc-200 text-zinc-950 text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Apply FPS + PvP Preset</span>
            </button>
          </div>
        </div>

        {/* Filter & Search Row */}
        <div className="mt-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search mods, authors, features..."
              className="w-full h-10 pl-10 pr-4 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-white/30"
            />
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-white/[0.04] border border-white/8 overflow-x-auto">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  category === cat
                    ? 'bg-white/14 text-white'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Active profile notice for Vanilla */}
        {activeProfile.loader === 'Vanilla' && (
          <div className="mt-5 px-4 py-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-200">
            <strong>{activeProfile.name}</strong> uses the Vanilla loader. Enabled mods are saved to the profile and will activate if you switch its loader to StreetClient or Fabric.
          </div>
        )}

        {/* Mod Grid */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((mod) => {
            const enabled = activeProfile.modIds.includes(mod.id);
            return (
              <div
                key={mod.id}
                className={`p-5 rounded-2xl border transition-colors flex flex-col justify-between gap-4 ${
                  enabled
                    ? 'bg-white/[0.06] border-white/18'
                    : 'bg-white/[0.025] border-white/8 hover:border-white/14'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-[15px] font-bold text-white leading-snug">
                        {mod.name}
                      </h3>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-zinc-400 tabular-nums">
                        <span>{mod.author}</span>
                        <span className="text-zinc-600">·</span>
                        <span>{mod.category}</span>
                        <span className="text-zinc-600">·</span>
                        <span className="font-mono">v{mod.version}</span>
                        <span className="text-zinc-600">·</span>
                        <span>{mod.downloads}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={enabled}
                      aria-label={`Toggle ${mod.name}`}
                      onClick={() => onToggleMod(activeProfile.id, mod.id)}
                      className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${
                        enabled ? 'bg-white' : 'bg-zinc-700'
                      }`}
                    >
                      <span
                        className={`absolute top-1 left-1 w-4 h-4 rounded-full transition-transform duration-200 ${
                          enabled
                            ? 'translate-x-5 bg-zinc-950'
                            : 'translate-x-0 bg-zinc-300'
                        }`}
                      />
                    </button>
                  </div>

                  <p className="mt-3 text-xs text-zinc-300 leading-relaxed">
                    {mod.description}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-white/6 text-[11px] text-zinc-500">
                  <span>{mod.builtIn ? 'Built-in Street module' : 'Verified Modrinth JAR'}</span>
                  <span className={enabled ? 'text-emerald-400 flex items-center gap-1 font-medium' : ''}>
                    {enabled && <Check className="w-3 h-3" />}
                    {enabled ? 'Enabled on profile' : 'Disabled'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
};
