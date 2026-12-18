import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  ChevronDown,
  Copy,
  Minus,
  Plus,
  ShieldCheck,
  Square,
  UserCheck,
  X,
} from 'lucide-react';
import { Account, LauncherTab } from '../types/launcher';
import { PixelAvatar, StreetLogoMark } from './BrandMark';

interface TopBarProps {
  activeTab: LauncherTab;
  onSelectTab: (tab: LauncherTab) => void;
  activeAccount: Account;
  accounts: Account[];
  onSwitchAccount: (id: string) => void;
  featuredServer: string;
  onCopyServer: () => void;
  serverCopied: boolean;
  javaUpdateCount: number;
  windowedFrame: boolean;
  onMinimize: () => void;
  onToggleMaximize: () => void;
  onRequestClose: () => void;
}

const NAV_ITEMS: { id: LauncherTab; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'profiles', label: 'Profiles' },
  { id: 'skins', label: 'Skins' },
  { id: 'install', label: 'Install' },
  { id: 'mods', label: 'Mods' },
  { id: 'accounts', label: 'Accounts' },
  { id: 'settings', label: 'Settings' },
];

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  onSelectTab,
  activeAccount,
  accounts,
  onSwitchAccount,
  featuredServer,
  onCopyServer,
  serverCopied,
  javaUpdateCount,
  windowedFrame,
  onMinimize,
  onToggleMaximize,
  onRequestClose,
}) => {
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setAccountMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className="relative z-40 flex items-center justify-between gap-4 px-5 py-3.5 select-none">
      {/* Zone 1: Brand mark */}
      <button
        type="button"
        onClick={() => onSelectTab('home')}
        className="flex items-center gap-2.5 text-left group shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 rounded-lg pr-2 py-1"
      >
        <StreetLogoMark
          size={28}
          className="transition-transform duration-200 group-hover:scale-105"
        />
        <span
          className="text-[15px] font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Street Client
        </span>
      </button>

      {/* Zone 2: Floating Glass Navigation Dock */}
      <nav
        aria-label="Primary launcher navigation"
        className="flex items-center gap-0.5 p-1 rounded-xl bg-zinc-950/75 backdrop-blur-xl border border-white/10 shadow-[0_8px_32px_rgba(0,0,0,0.45)] overflow-x-auto max-w-full"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`relative px-3.5 py-1.5 text-[13px] font-medium rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 ${
                isActive ? 'text-white' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="street-nav-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  className="absolute inset-0 rounded-lg bg-white/14 border border-white/10 shadow-sm"
                />
              )}
              <span className="relative z-10 flex items-center gap-1.5">
                {item.label}
                {item.id === 'install' && javaUpdateCount > 0 && (
                  <span
                    className="text-[10px] font-mono font-semibold text-amber-400"
                    title="Auto-Java update available"
                  >
                    •
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Zone 3: Server quick-copy, Account switcher, Windows Caption Controls */}
      <div className="flex items-center gap-2 shrink-0">
        {/* Featured Server quick connect */}
        <button
          type="button"
          onClick={onCopyServer}
          title="Click to copy featured server address"
          className="hidden xl:flex items-center gap-2 h-9 px-3 rounded-xl bg-zinc-950/75 hover:bg-zinc-900/90 backdrop-blur-xl border border-white/10 text-xs transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
          <span className="font-mono text-zinc-200">{featuredServer}</span>
          <span className="text-zinc-500">·</span>
          <span className="text-zinc-400 flex items-center gap-1">
            {serverCopied ? (
              <>
                <Check className="w-3 h-3 text-emerald-400" />
                <span className="text-emerald-400">Copied</span>
              </>
            ) : (
              <>
                <span>Live</span>
                <Copy className="w-3 h-3 opacity-60" />
              </>
            )}
          </span>
        </button>

        {/* Active Account Switcher */}
        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setAccountMenuOpen((o) => !o)}
            className="flex items-center gap-2 h-9 pl-2 pr-2.5 rounded-xl bg-zinc-950/75 hover:bg-zinc-900/90 backdrop-blur-xl border border-white/10 text-xs font-medium text-zinc-100 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
          >
            <PixelAvatar
              username={activeAccount.username}
              primary={activeAccount.skinPrimary}
              accent={activeAccount.skinAccent}
              eyeColor={activeAccount.eyeColor}
              customHeadUrl={activeAccount.customHeadUrl}
              size={22}
            />
            <span className="max-w-[110px] truncate">{activeAccount.username}</span>
            <ChevronDown
              className={`w-3.5 h-3.5 text-zinc-400 transition-transform duration-150 ${
                accountMenuOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          <AnimatePresence>
            {accountMenuOpen && (
              <motion.div
                initial={{ opacity: 0, y: 6, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, scale: 0.97 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                className="absolute right-0 mt-2 w-64 rounded-xl bg-[#111114]/95 backdrop-blur-2xl border border-white/10 shadow-[0_18px_48px_rgba(0,0,0,0.65)] p-1.5 z-50"
              >
                <div className="px-2.5 py-1.5 text-[11px] font-medium text-zinc-500">
                  Switch active account
                </div>
                <div className="space-y-0.5 max-h-56 overflow-y-auto">
                  {accounts.map((acc) => {
                    const isCurrent = acc.id === activeAccount.id;
                    return (
                      <button
                        key={acc.id}
                        type="button"
                        onClick={() => {
                          onSwitchAccount(acc.id);
                          setAccountMenuOpen(false);
                        }}
                        className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-lg text-left transition-colors ${
                          isCurrent
                            ? 'bg-white/10 text-white'
                            : 'text-zinc-300 hover:bg-white/6 hover:text-white'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <PixelAvatar
                            username={acc.username}
                            primary={acc.skinPrimary}
                            accent={acc.skinAccent}
                            eyeColor={acc.eyeColor}
                            customHeadUrl={acc.customHeadUrl}
                            size={26}
                          />
                          <div className="min-w-0">
                            <div className="text-[13px] font-medium truncate">{acc.username}</div>
                            <div className="text-[11px] text-zinc-400 flex items-center gap-1">
                              {acc.type === 'microsoft' ? (
                                <>
                                  <ShieldCheck className="w-3 h-3 text-emerald-400 shrink-0" />
                                  <span>Microsoft</span>
                                </>
                              ) : (
                                <>
                                  <UserCheck className="w-3 h-3 text-amber-400 shrink-0" />
                                  <span>Cracked / Offline</span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                        {isCurrent && <Check className="w-3.5 h-3.5 text-white shrink-0" />}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-1.5 pt-1.5 border-t border-white/8">
                  <button
                    type="button"
                    onClick={() => {
                      setAccountMenuOpen(false);
                      onSelectTab('accounts');
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-medium text-zinc-300 hover:text-white hover:bg-white/6 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Manage or add account</span>
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Native Windows 11 Caption Controls */}
        <div className="flex items-center h-9 rounded-xl bg-zinc-950/75 backdrop-blur-xl border border-white/10 overflow-hidden shrink-0">
          <button
            type="button"
            onClick={onMinimize}
            title="Minimize to Windows taskbar"
            aria-label="Minimize window"
            className="w-9 h-9 flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onToggleMaximize}
            title={windowedFrame ? 'Expand to fullscreen' : 'Switch to Windows framed mode'}
            aria-label="Toggle window frame"
            className="w-9 h-9 flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <Square className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={onRequestClose}
            title="Close Street Client"
            aria-label="Close window"
            className="w-9 h-9 flex items-center justify-center text-zinc-400 hover:text-white hover:bg-red-600/90 transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </header>
  );
};
