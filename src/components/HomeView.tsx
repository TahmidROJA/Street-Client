import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  ChevronDown,
  Download,
  Image as ImageIcon,
  Layers,
  Loader2,
  Play,
  SlidersHorizontal,
  Square,
  Terminal,
  Upload,
} from 'lucide-react';
import {
  GameProfile,
  JavaRuntime,
  LauncherSettings,
  LauncherTab,
  LaunchState,
  WallpaperItem,
} from '../types/launcher';

interface HomeViewProps {
  activeProfile: GameProfile;
  profiles: GameProfile[];
  onSelectProfile: (id: string) => void;
  activeJava: JavaRuntime | undefined;
  launchState: LaunchState;
  onLaunchGame: () => void;
  onStopGame: () => void;
  onOpenTab: (tab: LauncherTab) => void;
  onToggleConsole: () => void;
  wallpapers: WallpaperItem[];
  activeWallpaper: WallpaperItem;
  onSelectWallpaper: (id: string) => void;
  onUploadWallpaper: (file: File) => void;
  settings: LauncherSettings;
}

export const HomeView: React.FC<HomeViewProps> = ({
  activeProfile,
  profiles,
  onSelectProfile,
  activeJava,
  launchState,
  onLaunchGame,
  onStopGame,
  onOpenTab,
  onToggleConsole,
  wallpapers,
  activeWallpaper,
  onSelectWallpaper,
  onUploadWallpaper,
  settings,
}) => {
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [wallpaperMenuOpen, setWallpaperMenuOpen] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const profileDropdownRef = useRef<HTMLDivElement>(null);
  const wallpaperRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (profileDropdownRef.current && !profileDropdownRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
      if (wallpaperRef.current && !wallpaperRef.current.contains(e.target as Node)) {
        setWallpaperMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  useEffect(() => {
    if (launchState.phase !== 'running' || !launchState.startedAt) {
      setElapsedSec(0);
      return;
    }
    const tick = () => {
      setElapsedSec(Math.floor((Date.now() - (launchState.startedAt ?? Date.now())) / 1000));
    };
    tick();
    const interval = window.setInterval(tick, 1000);
    return () => window.clearInterval(interval);
  }, [launchState.phase, launchState.startedAt]);

  const formatTimer = (secs: number) => {
    const mins = Math.floor(secs / 60)
      .toString()
      .padStart(2, '0');
    const rem = (secs % 60).toString().padStart(2, '0');
    return `${mins}:${rem}`;
  };

  const isLaunching =
    launchState.phase !== 'idle' && launchState.phase !== 'running';
  const isRunning = launchState.phase === 'running';

  // Split title into brand/name + version for exact screenshot styling
  const displayTitle = activeProfile.name.replace(activeProfile.version, '').trim() || 'Street Client';

  return (
    <div className="relative flex-1 flex flex-col justify-end items-center px-6 pb-10 pt-4 select-none overflow-hidden">
      {/* Main Hero Lower-Center Overlay matching uploaded launcher screenshot */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-20 flex flex-col items-center text-center w-full max-w-2xl"
      >
        {/* Live Launch / Running Progress Drawer above Hero Title */}
        <AnimatePresence>
          {launchState.phase !== 'idle' && (
            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="mb-5 w-full max-w-md rounded-2xl bg-zinc-950/85 backdrop-blur-2xl border border-white/12 px-4 py-3 shadow-[0_16px_40px_rgba(0,0,0,0.55)]"
            >
              <div className="flex items-center justify-between gap-3 text-xs mb-2">
                <span className="text-zinc-200 font-medium truncate flex items-center gap-2">
                  {isRunning ? (
                    <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                  ) : (
                    <Loader2 className="w-3.5 h-3.5 text-white animate-spin shrink-0" />
                  )}
                  {launchState.detail}
                </span>
                <span className="font-mono text-zinc-400 tabular-nums shrink-0">
                  {isRunning ? formatTimer(elapsedSec) : `${launchState.progress}%`}
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                <motion.div
                  className={`h-full rounded-full ${
                    isRunning ? 'bg-emerald-400' : 'bg-white'
                  }`}
                  initial={{ width: 0 }}
                  animate={{ width: `${launchState.progress}%` }}
                  transition={{ duration: 0.25, ease: 'easeOut' }}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Bold Centered Title + Muted Version */}
        <h1
          className="text-4xl sm:text-[52px] font-extrabold tracking-[-0.03em] leading-none text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.65)] text-balance"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          {displayTitle}{' '}
          <span className="font-semibold text-zinc-400 tabular-nums">{activeProfile.version}</span>
        </h1>

        {/* Clean Unboxed Metadata Line (Zero-Pill discipline matching screenshot) */}
        <div className="mt-3 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-[13px] text-zinc-300/90 drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]">
          <span className="font-medium text-zinc-200">{activeProfile.loader}</span>
          <span className="text-zinc-500" aria-hidden="true">·</span>
          <span className="tabular-nums">Java {activeJava?.major ?? 25}</span>
          <span className="text-zinc-500" aria-hidden="true">·</span>
          <span className="tabular-nums">{activeProfile.ramGb} GB</span>
          <span className="text-zinc-500" aria-hidden="true">·</span>
          {activeJava?.status === 'update-available' && settings.autoJavaUpdate ? (
            <button
              type="button"
              onClick={() => onOpenTab('install')}
              className="text-amber-300 hover:text-amber-200 transition-colors underline decoration-amber-400/40 underline-offset-4"
            >
              Auto-Java {activeJava.latestVersion} ready
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-zinc-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              <span>Street SMP online</span>
            </span>
          )}
        </div>

        {/* Action Bar Dock matching uploaded screenshot */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {/* Primary Launch Split Control */}
          <div
            ref={profileDropdownRef}
            className="relative flex items-center p-1.5 rounded-2xl bg-zinc-950/75 backdrop-blur-xl border border-white/12 shadow-[0_14px_40px_rgba(0,0,0,0.55)]"
          >
            {isRunning ? (
              <motion.button
                type="button"
                whileHover={{ scale: 1.015 }}
                whileTap={{ scale: 0.975 }}
                onClick={onStopGame}
                className="flex items-center justify-center gap-2.5 h-11 px-7 rounded-xl bg-red-600 hover:bg-red-500 text-white text-[14px] font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>Stop game</span>
              </motion.button>
            ) : (
              <motion.button
                type="button"
                whileHover={isLaunching ? undefined : { scale: 1.015 }}
                whileTap={isLaunching ? undefined : { scale: 0.975 }}
                disabled={isLaunching}
                onClick={onLaunchGame}
                className="flex items-center justify-center gap-2.5 h-11 px-7 rounded-xl bg-white hover:bg-zinc-200 disabled:bg-zinc-300 text-zinc-950 text-[14px] font-semibold transition-colors whitespace-nowrap shrink-0 shadow-[0_2px_16px_rgba(255,255,255,0.18)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                {isLaunching ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Preparing...</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Launch game</span>
                  </>
                )}
              </motion.button>
            )}

            <button
              type="button"
              onClick={() => setProfileMenuOpen((prev) => !prev)}
              aria-label="Switch active profile"
              title="Switch profile & Minecraft version"
              className="ml-1 w-10 h-11 rounded-xl flex items-center justify-center text-zinc-300 hover:text-white hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
            >
              <ChevronDown
                className={`w-4 h-4 transition-transform duration-200 ${
                  profileMenuOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {/* Quick Profile Switcher Popover */}
            <AnimatePresence>
              {profileMenuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.96 }}
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute bottom-full left-0 mb-2.5 w-72 rounded-2xl bg-[#111114]/95 backdrop-blur-2xl border border-white/12 shadow-[0_20px_50px_rgba(0,0,0,0.7)] p-2 text-left z-50"
                >
                  <div className="flex items-center justify-between px-2.5 py-1.5 text-[11px] font-medium text-zinc-400">
                    <span>Select launch profile</span>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        onOpenTab('profiles');
                      }}
                      className="text-zinc-300 hover:text-white transition-colors"
                    >
                      Manage
                    </button>
                  </div>
                  <div className="space-y-0.5 max-h-60 overflow-y-auto">
                    {profiles.map((p) => {
                      const active = p.id === activeProfile.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            onSelectProfile(p.id);
                            setProfileMenuOpen(false);
                          }}
                          className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl transition-colors ${
                            active
                              ? 'bg-white/12 text-white'
                              : 'text-zinc-300 hover:bg-white/6 hover:text-white'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-[13px] font-semibold truncate">{p.name}</div>
                            <div className="text-[11px] text-zinc-400 tabular-nums">
                              {p.loader} · {p.version} · {p.ramGb} GB
                            </div>
                          </div>
                          {active && <Check className="w-4 h-4 text-white shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Secondary Utility Dock: Mods · Settings · Console */}
          <div className="flex items-center gap-0.5 p-1.5 rounded-2xl bg-zinc-950/75 backdrop-blur-xl border border-white/12 shadow-[0_14px_40px_rgba(0,0,0,0.55)]">
            <button
              type="button"
              onClick={() => onOpenTab('mods')}
              className="flex items-center gap-2 h-11 px-4 rounded-xl text-[13px] font-medium text-zinc-200 hover:text-white hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
            >
              <Layers className="w-4 h-4 text-zinc-400" />
              <span>Mods</span>
              <span className="text-[11px] font-mono text-zinc-500 tabular-nums">
                {activeProfile.modIds.length}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onOpenTab('settings')}
              className="flex items-center gap-2 h-11 px-4 rounded-xl text-[13px] font-medium text-zinc-200 hover:text-white hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
            >
              <SlidersHorizontal className="w-4 h-4 text-zinc-400" />
              <span>Settings</span>
            </button>
            <button
              type="button"
              onClick={onToggleConsole}
              className="flex items-center gap-2 h-11 px-4 rounded-xl text-[13px] font-medium text-zinc-200 hover:text-white hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
            >
              <Terminal className="w-4 h-4 text-zinc-400" />
              <span>Console</span>
            </button>
          </div>
        </div>
      </motion.div>

      {/* Bottom-Right Quick Wallpaper & Installer Dock */}
      <div
        ref={wallpaperRef}
        className="absolute right-5 bottom-5 z-30 flex items-center gap-2"
      >
        <button
          type="button"
          onClick={() => onOpenTab('install')}
          title="Open Setup.exe Installer & Auto-Java Manager"
          className="h-10 px-3.5 rounded-xl bg-zinc-950/75 hover:bg-zinc-900/90 backdrop-blur-xl border border-white/12 text-xs font-medium text-zinc-200 hover:text-white flex items-center gap-2 transition-colors shadow-lg whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5 text-zinc-400" />
          <span className="hidden sm:inline">Setup &amp; Auto-Java</span>
        </button>

        <button
          type="button"
          onClick={() => setWallpaperMenuOpen((v) => !v)}
          title="Change Background Wallpaper"
          aria-label="Change background wallpaper"
          className="w-10 h-10 rounded-xl bg-zinc-950/75 hover:bg-zinc-900/90 backdrop-blur-xl border border-white/12 text-zinc-200 hover:text-white flex items-center justify-center transition-colors shadow-lg"
        >
          <ImageIcon className="w-4 h-4" />
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) {
              onUploadWallpaper(file);
              setWallpaperMenuOpen(false);
            }
            e.target.value = '';
          }}
        />

        <AnimatePresence>
          {wallpaperMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.96 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="absolute bottom-full right-0 mb-2.5 w-72 rounded-2xl bg-[#111114]/95 backdrop-blur-2xl border border-white/12 shadow-[0_20px_50px_rgba(0,0,0,0.75)] p-3 z-50"
            >
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-xs font-semibold text-white">Background Wallpaper</span>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="text-[11px] text-zinc-300 hover:text-white flex items-center gap-1 transition-colors"
                >
                  <Upload className="w-3 h-3" />
                  <span>Upload</span>
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {wallpapers.map((wp) => {
                  const selected = wp.id === activeWallpaper.id;
                  return (
                    <button
                      key={wp.id}
                      type="button"
                      onClick={() => onSelectWallpaper(wp.id)}
                      className={`group relative rounded-xl overflow-hidden aspect-video border transition-all ${
                        selected
                          ? 'border-white ring-1 ring-white/40'
                          : 'border-white/10 hover:border-white/35'
                      }`}
                    >
                      <img
                        src={wp.url}
                        alt={wp.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent px-2 py-1 text-left">
                        <div className="text-[11px] font-medium text-white truncate">
                          {wp.name}
                        </div>
                      </div>
                      {selected && (
                        <div className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-white text-zinc-950 flex items-center justify-center">
                          <Check className="w-2.5 h-2.5" />
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
