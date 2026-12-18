import React, { useRef } from 'react';
import { motion } from 'framer-motion';
import { Check, Download, RotateCcw, Trash2, Upload } from 'lucide-react';
import { SETUP_LANGUAGES } from '../data/defaults';
import { GcProfile, LauncherSettings, WallpaperItem } from '../types/launcher';

interface SettingsViewProps {
  settings: LauncherSettings;
  wallpapers: WallpaperItem[];
  onUpdateSettings: (patch: Partial<LauncherSettings>) => void;
  onUploadWallpaper: (file: File) => void;
  onDeleteCustomWallpaper: (id: string) => void;
  onOpenInstallTab: () => void;
  onResetAll: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  wallpapers,
  onUpdateSettings,
  onUploadWallpaper,
  onDeleteCustomWallpaper,
  onOpenInstallTab,
  onResetAll,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
      className="flex-1 overflow-y-auto px-6 sm:px-10 pt-4 pb-12"
    >
      <div className="max-w-5xl mx-auto space-y-10">
        {/* Header */}
        <div className="pb-6 border-b border-white/8">
          <h1
            className="text-3xl font-extrabold tracking-tight text-white"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Launcher Settings
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            Customize background wallpapers, Auto-Java update policy, JVM memory defaults, and Windows desktop integration.
          </p>
        </div>

        {/* SECTION 1: Background Wallpaper Studio */}
        <section className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2
                className="text-lg font-bold text-white"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Background Wallpaper
              </h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Choose a curated voxel backdrop or upload your own high-resolution image.
              </p>
            </div>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="h-9 px-3.5 rounded-xl bg-white hover:bg-zinc-200 text-zinc-950 text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload custom wallpaper</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) onUploadWallpaper(f);
                e.target.value = '';
              }}
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            {wallpapers.map((wp) => {
              const selected = wp.id === settings.wallpaperId;
              return (
                <div
                  key={wp.id}
                  onClick={() => onUpdateSettings({ wallpaperId: wp.id })}
                  className={`group relative rounded-2xl overflow-hidden aspect-video border cursor-pointer transition-all ${
                    selected
                      ? 'border-white ring-2 ring-white/30'
                      : 'border-white/10 hover:border-white/35'
                  }`}
                >
                  <img
                    src={wp.url}
                    alt={wp.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent flex flex-col justify-end p-3">
                    <div className="text-xs font-semibold text-white truncate">{wp.name}</div>
                    <div className="text-[11px] text-zinc-400 truncate">{wp.subtitle}</div>
                  </div>
                  {selected && (
                    <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-white text-zinc-950 flex items-center justify-center shadow">
                      <Check className="w-3 h-3" />
                    </div>
                  )}
                  {wp.isCustom && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteCustomWallpaper(wp.id);
                      }}
                      title="Delete custom wallpaper"
                      className="absolute top-2 left-2 w-6 h-6 rounded-lg bg-black/70 hover:bg-red-600 text-zinc-200 hover:text-white flex items-center justify-center transition-colors"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {/* Wallpaper visual sliders */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-2">
            <div>
              <div className="flex justify-between text-xs mb-2">
                <span className="text-zinc-400">Backdrop Dim</span>
                <span className="font-mono text-zinc-200 tabular-nums">
                  {settings.wallpaperDim}%
                </span>
              </div>
              <input
                type="range"
                min={15}
                max={75}
                value={settings.wallpaperDim}
                onChange={(e) =>
                  onUpdateSettings({ wallpaperDim: Number(e.target.value) })
                }
                className="w-full street-slider"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-2">
                <span className="text-zinc-400">Homepage Blur</span>
                <span className="font-mono text-zinc-200 tabular-nums">
                  {settings.wallpaperBlur}px
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={12}
                value={settings.wallpaperBlur}
                onChange={(e) =>
                  onUpdateSettings({ wallpaperBlur: Number(e.target.value) })
                }
                className="w-full street-slider"
              />
            </div>

            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-medium text-zinc-200">Mouse Parallax</div>
                <div className="text-[11px] text-zinc-500">Subtle depth motion</div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.wallpaperParallax}
                onClick={() =>
                  onUpdateSettings({ wallpaperParallax: !settings.wallpaperParallax })
                }
                className={`relative w-10 h-6 rounded-full transition-colors shrink-0 ${
                  settings.wallpaperParallax ? 'bg-white' : 'bg-zinc-700'
                }`}
              >
                <span
                  className={`absolute top-1 left-1 w-4 h-4 rounded-full transition-transform duration-200 ${
                    settings.wallpaperParallax
                      ? 'translate-x-4 bg-zinc-950'
                      : 'translate-x-0 bg-zinc-300'
                  }`}
                />
              </button>
            </div>
          </div>
        </section>

        {/* SECTION 2: Auto-Java & Memory */}
        <section className="pt-8 border-t border-white/8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2
                className="text-lg font-bold text-white"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Auto-Java &amp; Performance
              </h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Configure default memory allocation and automatic Adoptium Temurin patching.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenInstallTab}
              className="h-9 px-3.5 rounded-xl bg-white/[0.07] hover:bg-white/[0.13] border border-white/10 text-xs font-medium text-white flex items-center gap-2 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Open Java &amp; Setup.exe</span>
            </button>
          </div>

          <div className="divide-y divide-white/[0.07] border-t border-b border-white/[0.07]">
            <div className="py-4 flex items-center justify-between gap-4">
              <div>
                <div className="text-sm font-medium text-white">Auto-Java Updates</div>
                <div className="text-xs text-zinc-500">
                  Automatically download and SHA-256 verify Adoptium Temurin security updates before launch.
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.autoJavaUpdate}
                onClick={() =>
                  onUpdateSettings({ autoJavaUpdate: !settings.autoJavaUpdate })
                }
                className={`relative w-10 h-6 rounded-full transition-colors shrink-0 ${
                  settings.autoJavaUpdate ? 'bg-emerald-500' : 'bg-zinc-700'
                }`}
              >
                <span
                  className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform duration-200 ${
                    settings.autoJavaUpdate ? 'translate-x-4' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="text-sm font-medium text-white">Default RAM Allocation</div>
                <div className="text-xs text-zinc-500">
                  Applied when creating new Street Client or Fabric profiles.
                </div>
              </div>
              <div className="flex items-center gap-3 w-full sm:w-56">
                <input
                  type="range"
                  min={2}
                  max={16}
                  step={1}
                  value={settings.defaultRamGb}
                  onChange={(e) =>
                    onUpdateSettings({ defaultRamGb: Number(e.target.value) })
                  }
                  className="flex-1 street-slider"
                />
                <span className="font-mono text-xs font-semibold text-white w-12 text-right tabular-nums">
                  {settings.defaultRamGb} GB
                </span>
              </div>
            </div>

            <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="text-sm font-medium text-white">Default Garbage Collector</div>
                <div className="text-xs text-zinc-500">
                  Generational ZGC minimizes frame drops on Java 25; G1GC is ideal for Java 21.
                </div>
              </div>
              <select
                value={settings.defaultGc}
                onChange={(e) =>
                  onUpdateSettings({ defaultGc: e.target.value as GcProfile })
                }
                className="h-9 px-3 rounded-xl bg-[#16161b] border border-white/12 text-xs text-white focus:outline-none focus:border-white/30"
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
        </section>

        {/* SECTION 3: Windows Desktop & Launcher */}
        <section className="pt-8 border-t border-white/8 space-y-5">
          <div>
            <h2
              className="text-lg font-bold text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Windows &amp; General
            </h2>
          </div>

          <div className="divide-y divide-white/[0.07] border-t border-b border-white/[0.07]">
            <div className="py-4 flex items-center justify-between gap-4">
              <div>
                <div className="text-sm font-medium text-white">Windows Framed Preview</div>
                <div className="text-xs text-zinc-500">
                  Display Street Client inside a rounded Windows 11 desktop window frame.
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.windowedFrame}
                onClick={() =>
                  onUpdateSettings({ windowedFrame: !settings.windowedFrame })
                }
                className={`relative w-10 h-6 rounded-full transition-colors shrink-0 ${
                  settings.windowedFrame ? 'bg-white' : 'bg-zinc-700'
                }`}
              >
                <span
                  className={`absolute top-1 left-1 w-4 h-4 rounded-full transition-transform duration-200 ${
                    settings.windowedFrame
                      ? 'translate-x-4 bg-zinc-950'
                      : 'translate-x-0 bg-zinc-300'
                  }`}
                />
              </button>
            </div>

            <div className="py-4 flex items-center justify-between gap-4">
              <div>
                <div className="text-sm font-medium text-white">Hide Launcher on Game Start</div>
                <div className="text-xs text-zinc-500">
                  Minimize Street Client to the Windows taskbar once Minecraft launches.
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.closeOnLaunch}
                onClick={() =>
                  onUpdateSettings({ closeOnLaunch: !settings.closeOnLaunch })
                }
                className={`relative w-10 h-6 rounded-full transition-colors shrink-0 ${
                  settings.closeOnLaunch ? 'bg-white' : 'bg-zinc-700'
                }`}
              >
                <span
                  className={`absolute top-1 left-1 w-4 h-4 rounded-full transition-transform duration-200 ${
                    settings.closeOnLaunch
                      ? 'translate-x-4 bg-zinc-950'
                      : 'translate-x-0 bg-zinc-300'
                  }`}
                />
              </button>
            </div>

            <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="text-sm font-medium text-white">Featured Server IP</div>
                <div className="text-xs text-zinc-500">
                  Displayed in the top bar for one-click copy &amp; quick join.
                </div>
              </div>
              <input
                type="text"
                value={settings.featuredServer}
                onChange={(e) => onUpdateSettings({ featuredServer: e.target.value })}
                className="h-9 px-3.5 rounded-xl bg-[#16161b] border border-white/12 text-xs font-mono text-white w-full sm:w-56 focus:outline-none focus:border-white/30"
              />
            </div>

            <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="text-sm font-medium text-white">Launcher &amp; Setup Language</div>
                <div className="text-xs text-zinc-500">
                  Synchronized with Street Client Setup.exe installer.
                </div>
              </div>
              <select
                value={settings.language}
                onChange={(e) => onUpdateSettings({ language: e.target.value })}
                className="h-9 px-3 rounded-xl bg-[#16161b] border border-white/12 text-xs text-white focus:outline-none focus:border-white/30"
              >
                {Object.keys(SETUP_LANGUAGES).map((lang) => (
                  <option key={lang} value={lang} className="bg-[#111114]">
                    {lang}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="button"
              onClick={onResetAll}
              className="h-9 px-4 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-xs font-medium text-red-300 flex items-center gap-2 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Launcher Data</span>
            </button>
          </div>
        </section>
      </div>
    </motion.div>
  );
};
