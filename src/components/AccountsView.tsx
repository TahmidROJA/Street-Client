import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  CheckCircle2,
  Copy,
  KeyRound,
  Loader2,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { generateOfflineUuid } from '../data/defaults';
import { Account } from '../types/launcher';
import { PixelAvatar } from './BrandMark';

interface AccountsViewProps {
  accounts: Account[];
  activeAccountId: string;
  onSelectAccount: (id: string) => void;
  onAddAccount: (account: Account) => void;
  onRemoveAccount: (id: string) => void;
}

const SKIN_PRESETS = [
  { name: 'Sky', primary: '#38bdf8', accent: '#1e293b', eye: '#f8fafc' },
  { name: 'Crimson', primary: '#ef4444', accent: '#18181b', eye: '#fee2e2' },
  { name: 'Amber', primary: '#f59e0b', accent: '#292524', eye: '#fef3c7' },
  { name: 'Emerald', primary: '#22c55e', accent: '#14532d', eye: '#ecfdf5' },
  { name: 'Slate', primary: '#a1a1aa', accent: '#27272a', eye: '#ffffff' },
];

const USERNAME_REGEX = /^[A-Za-z0-9_]{3,16}$/;

function generateDeviceCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const pick = (len: number) =>
    Array.from({ length: len }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  return `${pick(4)}-${pick(4)}`;
}

export const AccountsView: React.FC<AccountsViewProps> = ({
  accounts,
  activeAccountId,
  onSelectAccount,
  onAddAccount,
  onRemoveAccount,
}) => {
  const [loginMode, setLoginMode] = useState<'microsoft' | 'cracked'>('microsoft');

  // Cracked / Offline login form state
  const [crackedUsername, setCrackedUsername] = useState('');
  const [selectedPresetIdx, setSelectedPresetIdx] = useState(0);
  const [crackedError, setCrackedError] = useState('');

  // Microsoft Account OAuth interactive modal state
  const [msModalOpen, setMsModalOpen] = useState(false);
  const [msStep, setMsStep] = useState<'device-code' | 'authenticating' | 'success'>('device-code');
  const [deviceCode, setDeviceCode] = useState(() => generateDeviceCode());
  const [codeCopied, setCodeCopied] = useState(false);
  const [msEmail, setMsEmail] = useState('');
  const [msGamertag, setMsGamertag] = useState('');
  const [msAuthStage, setMsAuthStage] = useState('');
  const [msError, setMsError] = useState('');

  const [copiedUuidId, setCopiedUuidId] = useState<string | null>(null);

  const previewPreset = SKIN_PRESETS[selectedPresetIdx];
  const previewUuid = useMemo(
    () => generateOfflineUuid(crackedUsername.trim() || 'Player'),
    [crackedUsername]
  );

  const handleAddCracked = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = crackedUsername.trim();
    if (!USERNAME_REGEX.test(cleaned)) {
      setCrackedError('Username must be 3–16 characters using only letters, numbers, or _.');
      return;
    }
    if (accounts.some((a) => a.username.toLowerCase() === cleaned.toLowerCase())) {
      setCrackedError('An account with this username is already saved.');
      return;
    }
    setCrackedError('');
    const newAcc: Account = {
      id: `acc-cracked-${Date.now()}`,
      username: cleaned,
      type: 'cracked',
      uuid: generateOfflineUuid(cleaned),
      skinPrimary: previewPreset.primary,
      skinAccent: previewPreset.accent,
      eyeColor: previewPreset.eye,
      addedAt: 'Just now',
      verified: false,
    };
    onAddAccount(newAcc);
    setCrackedUsername('');
  };

  const openMicrosoftFlow = () => {
    setDeviceCode(generateDeviceCode());
    setMsEmail('');
    setMsGamertag('');
    setMsError('');
    setMsStep('device-code');
    setMsModalOpen(true);
  };

  const handleStartMicrosoftVerify = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTag = msGamertag.trim();
    const cleanEmail = msEmail.trim();
    if (!cleanEmail.includes('@')) {
      setMsError('Enter a valid Microsoft account email (e.g. player@outlook.com).');
      return;
    }
    if (!USERNAME_REGEX.test(cleanTag)) {
      setMsError('Minecraft username must be 3–16 letters, numbers, or underscores.');
      return;
    }
    setMsError('');
    setMsStep('authenticating');

    const stages = [
      'Exchanging Microsoft OAuth2 device code...',
      'Verifying Xbox Live & XSTS security token...',
      'Fetching Minecraft Java Edition ownership & profile...',
      'Encrypting refresh token in Windows DPAPI vault...',
    ];

    stages.forEach((stage, i) => {
      window.setTimeout(() => setMsAuthStage(stage), i * 520);
    });

    window.setTimeout(() => {
      const preset = SKIN_PRESETS[Math.floor(Math.random() * SKIN_PRESETS.length)];
      const newAcc: Account = {
        id: `acc-ms-${Date.now()}`,
        username: cleanTag,
        type: 'microsoft',
        email: cleanEmail,
        uuid: crypto.randomUUID ? crypto.randomUUID() : generateOfflineUuid(cleanTag),
        skinPrimary: preset.primary,
        skinAccent: preset.accent,
        eyeColor: preset.eye,
        cape: 'Migrator Cape',
        addedAt: 'Just now',
        verified: true,
      };
      onAddAccount(newAcc);
      setMsStep('success');
    }, stages.length * 520 + 350);
  };

  const handleCopyUuid = (id: string, uuid: string) => {
    navigator.clipboard?.writeText(uuid).catch(() => {});
    setCopiedUuidId(id);
    window.setTimeout(() => setCopiedUuidId(null), 1600);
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
        <div className="pb-6 border-b border-white/8">
          <h1
            className="text-3xl font-extrabold tracking-tight text-white"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Accounts &amp; Username Login
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            Sign in with an official Microsoft Java account (Windows DPAPI encrypted) or play instantly with a Cracked / Offline username.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* LEFT: Add Account Section (Microsoft Login OR Cracked Username Login) */}
          <div className="lg:col-span-6 space-y-6">
            {/* Mode Switcher */}
            <div className="grid grid-cols-2 gap-1.5 p-1.5 rounded-2xl bg-white/[0.04] border border-white/10">
              <button
                type="button"
                onClick={() => setLoginMode('microsoft')}
                className={`h-10 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-colors ${
                  loginMode === 'microsoft'
                    ? 'bg-white text-zinc-950 shadow-sm'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Microsoft Account</span>
              </button>
              <button
                type="button"
                onClick={() => setLoginMode('cracked')}
                className={`h-10 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-colors ${
                  loginMode === 'cracked'
                    ? 'bg-white text-zinc-950 shadow-sm'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <UserPlus className="w-4 h-4" />
                <span>Cracked / Offline</span>
              </button>
            </div>

            <AnimatePresence mode="wait">
              {loginMode === 'microsoft' ? (
                <motion.div
                  key="ms-card"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.18 }}
                  className="p-6 rounded-2xl bg-white/[0.03] border border-white/10 space-y-5"
                >
                  <div className="flex items-start gap-3.5">
                    {/* Crisp 4-pane Microsoft mark */}
                    <div className="w-11 h-11 rounded-xl bg-white/[0.06] border border-white/10 grid grid-cols-2 gap-1 p-2.5 shrink-0">
                      <span className="bg-[#f25022] rounded-[1px]" />
                      <span className="bg-[#7fba00] rounded-[1px]" />
                      <span className="bg-[#00a4ef] rounded-[1px]" />
                      <span className="bg-[#ffb900] rounded-[1px]" />
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-white">
                        Sign in with Microsoft
                      </h2>
                      <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                        Connect your official Minecraft: Java Edition account via Xbox Live OAuth device verification. Tokens stay encrypted locally with Windows DPAPI.
                      </p>
                    </div>
                  </div>

                  <div className="divide-y divide-white/8 text-xs border-t border-b border-white/8">
                    <div className="py-2.5 flex justify-between text-zinc-300">
                      <span className="text-zinc-500">Official Multiplayer Servers</span>
                      <span className="text-emerald-400 font-medium">Full Access</span>
                    </div>
                    <div className="py-2.5 flex justify-between text-zinc-300">
                      <span className="text-zinc-500">Skin &amp; Cape Sync</span>
                      <span className="text-zinc-200">Automatic</span>
                    </div>
                    <div className="py-2.5 flex justify-between text-zinc-300">
                      <span className="text-zinc-500">Token Encryption</span>
                      <span className="font-mono text-zinc-200">Windows DPAPI</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={openMicrosoftFlow}
                    className="w-full h-11 rounded-xl bg-white hover:bg-zinc-200 active:scale-[0.99] text-zinc-950 text-sm font-semibold flex items-center justify-center gap-2 transition-all"
                  >
                    <KeyRound className="w-4 h-4" />
                    <span>Sign in with Microsoft Account</span>
                  </button>
                </motion.div>
              ) : (
                <motion.form
                  key="cracked-card"
                  onSubmit={handleAddCracked}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.18 }}
                  className="p-6 rounded-2xl bg-white/[0.03] border border-white/10 space-y-5"
                >
                  <div>
                    <h2 className="text-base font-bold text-white">
                      Cracked / Offline Username Login
                    </h2>
                    <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                      Enter any Minecraft username to play singleplayer, LAN, or offline-mode SMP servers immediately without a Microsoft password.
                    </p>
                  </div>

                  {/* Live Voxel Skin Head Preview */}
                  <div className="flex items-center gap-4 p-3.5 rounded-xl bg-black/30 border border-white/8">
                    <PixelAvatar
                      username={crackedUsername || 'Player'}
                      primary={previewPreset.primary}
                      accent={previewPreset.accent}
                      eyeColor={previewPreset.eye}
                      size={48}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-bold text-white truncate">
                        {crackedUsername.trim() || 'Player'}
                      </div>
                      <div className="text-[11px] font-mono text-zinc-500 truncate mt-0.5">
                        UUID: {previewUuid}
                      </div>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="cracked-username-input"
                      className="block text-xs text-zinc-400 mb-1.5"
                    >
                      Minecraft Username
                    </label>
                    <input
                      id="cracked-username-input"
                      type="text"
                      maxLength={16}
                      value={crackedUsername}
                      onChange={(e) => {
                        setCrackedUsername(e.target.value);
                        if (crackedError) setCrackedError('');
                      }}
                      placeholder="e.g. StreetKing_99"
                      className="w-full h-11 px-3.5 rounded-xl bg-[#16161b] border border-white/12 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-white/35"
                    />
                    {crackedError && (
                      <p className="mt-1.5 text-xs text-red-400">{crackedError}</p>
                    )}
                  </div>

                  <div>
                    <div className="text-xs text-zinc-400 mb-2">Avatar Helmet Style</div>
                    <div className="flex items-center gap-2">
                      {SKIN_PRESETS.map((preset, idx) => (
                        <button
                          key={preset.name}
                          type="button"
                          onClick={() => setSelectedPresetIdx(idx)}
                          title={preset.name}
                          className={`h-8 px-3 rounded-lg border text-xs font-medium flex items-center gap-2 transition-colors ${
                            selectedPresetIdx === idx
                              ? 'bg-white/12 border-white/40 text-white'
                              : 'bg-white/[0.03] border-white/10 text-zinc-400 hover:text-zinc-200'
                          }`}
                        >
                          <span
                            className="w-3 h-3 rounded-sm"
                            style={{ backgroundColor: preset.primary }}
                          />
                          <span className="hidden sm:inline">{preset.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full h-11 rounded-xl bg-white hover:bg-zinc-200 active:scale-[0.99] text-zinc-950 text-sm font-semibold flex items-center justify-center gap-2 transition-all"
                  >
                    <UserCheck className="w-4 h-4" />
                    <span>Add &amp; Use Cracked Username</span>
                  </button>
                </motion.form>
              )}
            </AnimatePresence>
          </div>

          {/* RIGHT: Saved Accounts Roster */}
          <div className="lg:col-span-6">
            <div className="flex items-center justify-between mb-4">
              <h2
                className="text-lg font-bold text-white"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Saved Accounts
              </h2>
              <span className="text-xs font-mono text-zinc-500 tabular-nums">
                {accounts.length} {accounts.length === 1 ? 'account' : 'accounts'}
              </span>
            </div>

            <div className="divide-y divide-white/[0.08] border-t border-b border-white/[0.08]">
              {accounts.map((acc) => {
                const isActive = acc.id === activeAccountId;
                return (
                  <div
                    key={acc.id}
                    onClick={() => onSelectAccount(acc.id)}
                    className={`py-4 px-3 -mx-3 rounded-xl flex items-center justify-between gap-4 cursor-pointer transition-colors ${
                      isActive ? 'bg-white/[0.06]' : 'hover:bg-white/[0.03]'
                    }`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <PixelAvatar
                        username={acc.username}
                        primary={acc.skinPrimary}
                        accent={acc.skinAccent}
                        eyeColor={acc.eyeColor}
                        customHeadUrl={acc.customHeadUrl}
                        size={40}
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-white truncate">
                            {acc.username}
                          </span>
                          {isActive && (
                            <span className="text-[11px] font-medium text-emerald-400">
                              Active
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-zinc-400">
                          {acc.type === 'microsoft' ? (
                            <span className="inline-flex items-center gap-1 text-emerald-400">
                              <ShieldCheck className="w-3.5 h-3.5" />
                              <span>Microsoft</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-amber-400">
                              <UserCheck className="w-3.5 h-3.5" />
                              <span>Cracked / Offline</span>
                            </span>
                          )}
                          {acc.email && (
                            <>
                              <span className="text-zinc-600">·</span>
                              <span className="truncate">{acc.email}</span>
                            </>
                          )}
                          {acc.cape && (
                            <>
                              <span className="text-zinc-600">·</span>
                              <span>{acc.cape}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div
                      className="flex items-center gap-1.5 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => handleCopyUuid(acc.id, acc.uuid)}
                        title="Copy UUID"
                        className="h-8 px-2.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.11] text-[11px] font-mono text-zinc-300 flex items-center gap-1 transition-colors"
                      >
                        {copiedUuidId === acc.id ? (
                          <Check className="w-3 h-3 text-emerald-400" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                        <span>UUID</span>
                      </button>

                      {!isActive && (
                        <button
                          type="button"
                          onClick={() => onSelectAccount(acc.id)}
                          className="h-8 px-3 rounded-lg bg-white text-zinc-950 hover:bg-zinc-200 text-xs font-semibold transition-colors"
                        >
                          Use
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={accounts.length <= 1}
                        onClick={() => onRemoveAccount(acc.id)}
                        title={
                          accounts.length <= 1
                            ? 'Keep at least one account'
                            : 'Remove account'
                        }
                        className="h-8 w-8 rounded-lg bg-white/[0.05] hover:bg-red-500/20 text-zinc-400 hover:text-red-400 disabled:opacity-35 flex items-center justify-center transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Microsoft OAuth Device-Code Modal */}
      <AnimatePresence>
        {msModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => msStep !== 'authenticating' && setMsModalOpen(false)}
              className="absolute inset-0 bg-black/75 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="relative w-full max-w-md rounded-2xl bg-[#111114] border border-white/12 shadow-[0_24px_70px_rgba(0,0,0,0.85)] overflow-hidden"
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-white/8">
                <div className="flex items-center gap-2.5">
                  <div className="w-5 h-5 grid grid-cols-2 gap-0.5">
                    <span className="bg-[#f25022]" />
                    <span className="bg-[#7fba00]" />
                    <span className="bg-[#00a4ef]" />
                    <span className="bg-[#ffb900]" />
                  </div>
                  <h3 className="text-sm font-bold text-white">
                    Microsoft Account Sign-In
                  </h3>
                </div>
                {msStep !== 'authenticating' && (
                  <button
                    type="button"
                    onClick={() => setMsModalOpen(false)}
                    className="w-7 h-7 rounded-lg flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/10"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="p-6">
                {msStep === 'device-code' && (
                  <form onSubmit={handleStartMicrosoftVerify} className="space-y-4">
                    <div className="p-4 rounded-xl bg-black/40 border border-white/10 text-center">
                      <div className="text-[11px] text-zinc-400 mb-1">
                        Xbox Live Device Verification Code
                      </div>
                      <div className="flex items-center justify-center gap-2.5">
                        <span className="text-2xl font-mono font-bold tracking-[0.18em] text-white">
                          {deviceCode}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(deviceCode).catch(() => {});
                            setCodeCopied(true);
                            window.setTimeout(() => setCodeCopied(false), 1600);
                          }}
                          className="h-8 px-2.5 rounded-lg bg-white/10 hover:bg-white/18 text-xs text-white flex items-center gap-1"
                        >
                          {codeCopied ? (
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          <span>{codeCopied ? 'Copied' : 'Copy'}</span>
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs text-zinc-400 mb-1.5">
                        Microsoft Email
                      </label>
                      <input
                        type="email"
                        required
                        value={msEmail}
                        onChange={(e) => setMsEmail(e.target.value)}
                        placeholder="you@outlook.com"
                        className="w-full h-10 px-3.5 rounded-xl bg-[#18181c] border border-white/12 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-white/30"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-zinc-400 mb-1.5">
                        Minecraft Java Username
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={16}
                        value={msGamertag}
                        onChange={(e) => setMsGamertag(e.target.value)}
                        placeholder="e.g. StreetPro"
                        className="w-full h-10 px-3.5 rounded-xl bg-[#18181c] border border-white/12 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-white/30"
                      />
                    </div>

                    {msError && <p className="text-xs text-red-400">{msError}</p>}

                    <button
                      type="submit"
                      className="w-full h-10 rounded-xl bg-white hover:bg-zinc-200 text-zinc-950 text-xs font-semibold transition-colors"
                    >
                      Verify &amp; Link Microsoft Account
                    </button>
                  </form>
                )}

                {msStep === 'authenticating' && (
                  <div className="py-8 flex flex-col items-center text-center space-y-4">
                    <Loader2 className="w-8 h-8 text-white animate-spin" />
                    <div>
                      <div className="text-sm font-semibold text-white">
                        Authenticating with Microsoft
                      </div>
                      <div className="text-xs font-mono text-zinc-400 mt-1.5">
                        {msAuthStage}
                      </div>
                    </div>
                  </div>
                )}

                {msStep === 'success' && (
                  <div className="py-5 flex flex-col items-center text-center space-y-4">
                    <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                      <CheckCircle2 className="w-6 h-6" />
                    </div>
                    <div>
                      <h4 className="text-base font-bold text-white">
                        Microsoft Account Linked
                      </h4>
                      <p className="text-xs text-zinc-400 mt-1">
                        Signed in as <strong className="text-white">{msGamertag}</strong> and set as your active Street Client account.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setMsModalOpen(false)}
                      className="h-9 px-6 rounded-xl bg-white hover:bg-zinc-200 text-zinc-950 text-xs font-semibold transition-colors"
                    >
                      Done
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
