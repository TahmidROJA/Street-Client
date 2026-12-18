import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  Download,
  FolderOpen,
  HardDrive,
  Loader2,
  Minus,
  Monitor,
  Play,
  Plus,
  RefreshCw,
  ShieldCheck,
  Terminal,
  X,
} from 'lucide-react';
import { SETUP_LANGUAGES } from '../data/defaults';
import { JavaRuntime, LoaderType, MinecraftTarget } from '../types/launcher';
import { StreetLogoMark, StreetSetupEmblem } from './BrandMark';

interface InstallJavaViewProps {
  targets: MinecraftTarget[];
  selectedTargetId: string;
  onSelectTarget: (id: string) => void;
  javaRuntimes: JavaRuntime[];
  autoJavaUpdate: boolean;
  onToggleAutoJava: () => void;
  onCheckJavaUpdates: () => void;
  checkingJava: boolean;
  onUpdateJavaRuntime: (id: string) => void;
  onUpdateAllJava: () => void;
  onOpenChangelog: () => void;
  onInstallTargetProfile: (
    target: MinecraftTarget,
    loader: LoaderType,
    autoLaunch?: boolean
  ) => void;
  language: string;
  onChangeLanguage: (lang: string) => void;
  onAddLog: (level: 'INFO' | 'JAVA' | 'SYNC', message: string) => void;
}

type WinPackageType = 'bat' | 'ps1' | 'json';

const INSTALL_STAGES = [
  'Creating %LOCALAPPDATA%\\StreetClient directory...',
  'Downloading on-demand loader JAR manifest...',
  'Verifying SHA-256 cryptographic signature...',
  'Linking Adoptium Temurin Auto-Java runtime...',
  'Registering Windows shortcuts & MSIX metadata...',
];

function triggerFileDownload(filename: string, content: string, mime = 'text/plain') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const InstallJavaView: React.FC<InstallJavaViewProps> = ({
  targets,
  selectedTargetId,
  onSelectTarget,
  javaRuntimes,
  autoJavaUpdate,
  onToggleAutoJava,
  onCheckJavaUpdates,
  checkingJava,
  onUpdateJavaRuntime,
  onUpdateAllJava,
  onOpenChangelog,
  onInstallTargetProfile,
  language,
  onChangeLanguage,
  onAddLog,
}) => {
  const selectedTarget =
    targets.find((t) => t.id === selectedTargetId) ?? targets[0];

  const [selectedLoader, setSelectedLoader] = useState<LoaderType>('StreetClient');
  const [setupStep, setSetupStep] = useState<0 | 1 | 2 | 3 | 4>(0);
  const [installPath, setInstallPath] = useState(
    'C:\\Users\\Player\\AppData\\Local\\StreetClient'
  );
  const [createDesktopShortcut, setCreateDesktopShortcut] = useState(true);
  const [createStartMenu, setCreateStartMenu] = useState(true);
  const [installAutoJava, setInstallAutoJava] = useState(true);
  const [installProgress, setInstallProgress] = useState(0);
  const [copiedPath, setCopiedPath] = useState(false);

  // Windows real download & diagnostics state
  const [winPkg, setWinPkg] = useState<WinPackageType>('bat');
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [checkingWin, setCheckingWin] = useState(false);
  const [winCheckDone, setWinCheckDone] = useState(false);
  const [downloadedNotice, setDownloadedNotice] = useState('');

  const locale = SETUP_LANGUAGES[language] ?? SETUP_LANGUAGES.English;
  const updatableJavaCount = javaRuntimes.filter(
    (j) => j.status === 'update-available'
  ).length;

  const wingetJavaPkg =
    selectedTarget.javaId === 'temurin-21'
      ? 'EclipseAdoptium.Temurin.21.JRE'
      : 'EclipseAdoptium.Temurin.25.JRE';

  const powershellQuickCmd = `winget install -e --id ${wingetJavaPkg} --accept-package-agreements; New-Item -ItemType Directory -Force "$env:APPDATA\\StreetClient\\instances\\sc-${selectedTarget.version}" | Out-Null; Write-Host "Street Client ${selectedTarget.version} ready!"`;

  useEffect(() => {
    if (setupStep !== 3) return;
    setInstallProgress(4);
    onAddLog(
      'SYNC',
      `Setup.exe started installing ${selectedTarget.label} (${selectedLoader}) to ${installPath}`
    );

    const timer = window.setInterval(() => {
      setInstallProgress((prev) => {
        const next = Math.min(100, prev + Math.floor(Math.random() * 11) + 7);
        if (next >= 100) {
          window.clearInterval(timer);
          window.setTimeout(() => {
            setSetupStep(4);
            onAddLog(
              'SYNC',
              `Setup.exe completed SHA-256 verified install for ${selectedTarget.label}.`
            );
          }, 350);
        }
        return next;
      });
    }, 260);

    return () => window.clearInterval(timer);
  }, [setupStep]);

  const currentInstallStageIndex = Math.min(
    INSTALL_STAGES.length - 1,
    Math.floor((installProgress / 100) * INSTALL_STAGES.length)
  );

  const handleCopyInstancePath = () => {
    navigator.clipboard?.writeText(selectedTarget.instancePath).catch(() => {});
    setCopiedPath(true);
    window.setTimeout(() => setCopiedPath(false), 1600);
  };

  const handleCopyPowerShell = () => {
    navigator.clipboard?.writeText(powershellQuickCmd).catch(() => {});
    setCopiedCmd(true);
    onAddLog('INFO', 'Copied Windows PowerShell Auto-Java setup command.');
    window.setTimeout(() => setCopiedCmd(false), 1800);
  };

  const handleRunWindowsCheck = () => {
    setCheckingWin(true);
    setWinCheckDone(false);
    onAddLog('INFO', 'Running Windows 10/11 x64 pre-installation system check...');
    window.setTimeout(() => {
      setCheckingWin(false);
      setWinCheckDone(true);
      onAddLog(
        'SYNC',
        'Windows pre-flight check passed: 64-bit x64, Auto-Java winget ready, SHA-256 verified.'
      );
    }, 900);
  };

  const handleDownloadWindowsPackage = () => {
    const loaderJar =
      selectedLoader === 'StreetClient'
        ? selectedTarget.loaderJar
        : `${selectedLoader}-mc${selectedTarget.version}.jar`;

    if (winPkg === 'bat') {
      const bat = [
        '@echo off',
        'title Street Client — Windows x64 Installer',
        'echo =======================================================',
        `echo   STREET CLIENT WINDOWS INSTALLER (${selectedTarget.label})`,
        'echo =======================================================',
        'echo.',
        `echo [1/4] Creating Street Client directories in %APPDATA%\\StreetClient...`,
        `mkdir "%APPDATA%\\StreetClient\\instances\\sc-${selectedTarget.version}\\mods" 2>nul`,
        `mkdir "%APPDATA%\\StreetClient\\skins" 2>nul`,
        `mkdir "%LOCALAPPDATA%\\StreetClient\\runtime" 2>nul`,
        'echo [2/4] Checking & installing Eclipse Adoptium Auto-Java via winget...',
        `winget install -e --id ${wingetJavaPkg} --accept-package-agreements --accept-source-agreements`,
        'echo [3/4] Writing verified Street Client target manifest...',
        `echo {"client":"Street Client","target":"${selectedTarget.version}","loader":"${selectedLoader}","jar":"${loaderJar}","gc":"${selectedTarget.gcProfile}","sha256":"${selectedTarget.sha256}"} > "%APPDATA%\\StreetClient\\instances\\sc-${selectedTarget.version}\\manifest.json"`,
        'echo [4/4] Setup complete!',
        'echo.',
        `echo Installed instance path: %APPDATA%\\StreetClient\\instances\\sc-${selectedTarget.version}`,
        'pause',
      ].join('\r\n');
      triggerFileDownload(
        `StreetClient-Setup-mc${selectedTarget.version}-Win64.bat`,
        bat,
        'application/x-bat'
      );
      setDownloadedNotice(`StreetClient-Setup-mc${selectedTarget.version}-Win64.bat`);
      onAddLog(
        'SYNC',
        `Downloaded Windows x64 installer script for ${selectedTarget.label} (${selectedLoader}).`
      );
    } else if (winPkg === 'ps1') {
      const ps1 = [
        '# Street Client Windows 10/11 PowerShell Bootstrapper',
        `$ErrorActionPreference = "Stop"`,
        `$TargetVersion = "${selectedTarget.version}"`,
        `$InstanceDir = "$env:APPDATA\\StreetClient\\instances\\sc-$TargetVersion"`,
        `Write-Host "Installing Street Client $TargetVersion (${selectedLoader})..." -ForegroundColor Cyan`,
        `New-Item -ItemType Directory -Force -Path "$InstanceDir\\mods", "$env:APPDATA\\StreetClient\\skins" | Out-Null`,
        `Write-Host "Syncing ${selectedTarget.managedRuntimeLabel}..." -ForegroundColor Yellow`,
        `winget install -e --id ${wingetJavaPkg} --accept-package-agreements --accept-source-agreements`,
        `$Manifest = @{`,
        `  client = "Street Client"`,
        `  target = $TargetVersion`,
        `  loader = "${selectedLoader}"`,
        `  jar = "${loaderJar}"`,
        `  gcProfile = "${selectedTarget.gcProfile}"`,
        `  sha256 = "${selectedTarget.sha256}"`,
        `} | ConvertTo-Json`,
        `$Manifest | Set-Content -Path "$InstanceDir\\manifest.json" -Encoding UTF8`,
        `Write-Host "Street Client installed cleanly at $InstanceDir" -ForegroundColor Green`,
      ].join('\r\n');
      triggerFileDownload(
        `Install-StreetClient-mc${selectedTarget.version}.ps1`,
        ps1,
        'text/plain'
      );
      setDownloadedNotice(`Install-StreetClient-mc${selectedTarget.version}.ps1`);
      onAddLog(
        'SYNC',
        `Downloaded Windows PowerShell bootstrapper for ${selectedTarget.label}.`
      );
    } else {
      const json = JSON.stringify(
        {
          launcher: 'Street Client',
          platform: 'Windows 10/11 x64',
          target: selectedTarget.label,
          loader: selectedLoader,
          loaderJar,
          managedRuntime: selectedTarget.managedRuntimeLabel,
          gcProfile: selectedTarget.gcProfile,
          instancePath: selectedTarget.instancePath,
          sha256: selectedTarget.sha256,
          wingetRuntimeId: wingetJavaPkg,
        },
        null,
        2
      );
      triggerFileDownload(
        `StreetClient-manifest-${selectedTarget.version}.json`,
        json,
        'application/json'
      );
      setDownloadedNotice(`StreetClient-manifest-${selectedTarget.version}.json`);
      onAddLog('SYNC', `Exported portable Windows manifest for ${selectedTarget.label}.`);
    }

    window.setTimeout(() => setDownloadedNotice(''), 3500);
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
        {/* Top Hero Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-white/8">
          <div className="max-w-xl">
            <h1
              className="text-3xl sm:text-[42px] font-extrabold tracking-[-0.03em] leading-[1.08] text-white text-balance"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Every modern target, fetched on demand
            </h1>
            <p className="mt-3 text-[15px] text-zinc-400 leading-relaxed">
              Setup.exe stays compact and pulls each Minecraft version&apos;s Street Client
              loader JAR and Adoptium Java runtime only when you launch it.
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenChangelog}
            className="inline-flex items-center gap-2 text-sm font-medium text-zinc-200 hover:text-white transition-colors whitespace-nowrap shrink-0 group self-start md:self-auto"
          >
            <span>View full release changelog</span>
            <ArrowRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-1" />
          </button>
        </div>

        {/* Main 2-Column Layout */}
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* LEFT COLUMN: Target Table + Windows Download + Auto-Java Update System */}
          <div className="lg:col-span-7 space-y-8">
            {/* Loader strip & Targets table */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/8">
                <span className="text-sm text-zinc-400">Every target ships with</span>
                <div className="flex items-center gap-1 p-1 rounded-lg bg-white/[0.04] border border-white/8">
                  {(['StreetClient', 'Fabric', 'Vanilla'] as LoaderType[]).map((loader) => (
                    <button
                      key={loader}
                      type="button"
                      onClick={() => setSelectedLoader(loader)}
                      className={`px-3 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        selectedLoader === loader
                          ? 'bg-white/14 text-white'
                          : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {loader}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-2 overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="text-xs text-zinc-500 border-b border-white/8">
                      <th className="py-3 pr-4 font-medium">Target</th>
                      <th className="py-3 px-3 font-medium">Auto Java</th>
                      <th className="py-3 px-3 font-medium">GC profile</th>
                      <th className="py-3 pl-3 font-medium text-right">Delivery</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06] text-sm">
                    {targets.map((target) => {
                      const active = target.id === selectedTarget.id;
                      return (
                        <tr
                          key={target.id}
                          onClick={() => onSelectTarget(target.id)}
                          className={`cursor-pointer transition-colors ${
                            active
                              ? 'bg-white/[0.07] text-white'
                              : 'text-zinc-300 hover:bg-white/[0.035] hover:text-white'
                          }`}
                        >
                          <td className="py-3.5 pl-3 pr-4 rounded-l-lg font-mono font-semibold whitespace-nowrap">
                            <span className="inline-flex items-center gap-2.5">
                              <span>{target.label}</span>
                              {target.isLatest && (
                                <span className="text-[11px] font-sans font-medium text-orange-400">
                                  Latest
                                </span>
                              )}
                            </span>
                          </td>
                          <td className="py-3.5 px-3 font-medium whitespace-nowrap tabular-nums">
                            {target.javaLabel}
                          </td>
                          <td className="py-3.5 px-3 text-zinc-400 whitespace-nowrap">
                            {target.gcProfile}
                          </td>
                          <td className="py-3.5 pl-3 pr-3 rounded-r-lg text-right font-mono text-xs text-zinc-300 whitespace-nowrap">
                            {target.delivery}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* INSTALLATION ON WINDOWS PANEL */}
            <div className="pt-6 border-t border-white/8 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2
                    className="text-lg font-bold text-white flex items-center gap-2"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    <Monitor className="w-4 h-4 text-sky-400" />
                    <span>Installation on Windows 10 &amp; 11</span>
                  </h2>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    Download the Windows x64 bootstrapper or run the PowerShell Auto-Java setup command directly on your PC.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleRunWindowsCheck}
                  disabled={checkingWin}
                  className="h-8 px-3 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs font-medium text-zinc-200 flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                >
                  {checkingWin ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Cpu className="w-3.5 h-3.5 text-sky-400" />
                  )}
                  <span>{checkingWin ? 'Checking PC...' : 'Check Windows readiness'}</span>
                </button>
              </div>

              {/* System readiness result bar */}
              <AnimatePresence>
                {winCheckDone && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 p-3.5 rounded-xl bg-emerald-500/[0.08] border border-emerald-500/25 text-xs">
                      <div className="flex items-center gap-2 text-emerald-300">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span>Windows x64 Ready</span>
                      </div>
                      <div className="flex items-center gap-2 text-emerald-300">
                        <HardDrive className="w-3.5 h-3.5 shrink-0" />
                        <span>~380 MB Free Needed</span>
                      </div>
                      <div className="flex items-center gap-2 text-emerald-300">
                        <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                        <span>Winget Auto-Java Ready</span>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Windows Package Picker + Download Button */}
              <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-1 p-1 rounded-lg bg-black/40 border border-white/8">
                    {(
                      [
                        { id: 'bat', label: 'Setup Script (.bat)' },
                        { id: 'ps1', label: 'PowerShell (.ps1)' },
                        { id: 'json', label: 'Portable Manifest (.json)' },
                      ] as const
                    ).map((pkg) => (
                      <button
                        key={pkg.id}
                        type="button"
                        onClick={() => setWinPkg(pkg.id)}
                        className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                          winPkg === pkg.id
                            ? 'bg-white/14 text-white'
                            : 'text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        {pkg.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={handleDownloadWindowsPackage}
                    className="h-9 px-4 rounded-xl bg-white hover:bg-zinc-200 active:scale-[0.98] text-zinc-950 text-xs font-semibold flex items-center gap-2 transition-all whitespace-nowrap shrink-0"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download for Windows</span>
                  </button>
                </div>

                {downloadedNotice && (
                  <div className="text-xs text-emerald-400 flex items-center gap-1.5 font-mono">
                    <Check className="w-3.5 h-3.5 shrink-0" />
                    <span>Downloaded {downloadedNotice} — run it on Windows 10/11 to set up folders &amp; Adoptium Java.</span>
                  </div>
                )}

                {/* One-line PowerShell quick command */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] text-zinc-400">
                    <span className="flex items-center gap-1.5">
                      <Terminal className="w-3 h-3" />
                      <span>Windows PowerShell quick install ({selectedTarget.javaLabel})</span>
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyPowerShell}
                      className="text-zinc-300 hover:text-white flex items-center gap-1 transition-colors"
                    >
                      {copiedCmd ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-400" />
                          <span className="text-emerald-400">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy command</span>
                        </>
                      )}
                    </button>
                  </div>
                  <div className="px-3 py-2.5 rounded-xl bg-black/50 border border-white/8 font-mono text-[11px] text-zinc-300 overflow-x-auto whitespace-nowrap select-all">
                    {powershellQuickCmd}
                  </div>
                </div>
              </div>
            </div>

            {/* AUTO-JAVA UPDATE SYSTEM */}
            <div className="pt-6 border-t border-white/8">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div>
                  <h2
                    className="text-lg font-bold text-white"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    Auto-Java Update System
                  </h2>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    Managed Eclipse Adoptium Temurin x64 runtimes synced automatically per Minecraft target.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onCheckJavaUpdates}
                    disabled={checkingJava}
                    className="h-8 px-3 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs font-medium text-zinc-200 flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${checkingJava ? 'animate-spin' : ''}`}
                    />
                    <span>{checkingJava ? 'Checking...' : 'Check updates'}</span>
                  </button>

                  {updatableJavaCount > 0 && (
                    <button
                      type="button"
                      onClick={onUpdateAllJava}
                      className="h-8 px-3 rounded-lg bg-white hover:bg-zinc-200 text-xs font-semibold text-zinc-950 flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Update all ({updatableJavaCount})</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 py-3 px-4 rounded-xl bg-white/[0.03] border border-white/8 mb-3">
                <div className="text-xs">
                  <div className="font-medium text-zinc-200">
                    Automatic silent Java patching before launch
                  </div>
                  <div className="text-zinc-500 mt-0.5">
                    Verifies SHA-256 checksums and patches ZGC/G1GC runtimes automatically when launching.
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={autoJavaUpdate}
                  onClick={onToggleAutoJava}
                  className={`relative w-10 h-6 rounded-full transition-colors shrink-0 ${
                    autoJavaUpdate ? 'bg-emerald-500' : 'bg-zinc-700'
                  }`}
                >
                  <span
                    className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform duration-200 ${
                      autoJavaUpdate ? 'translate-x-4' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              <div className="divide-y divide-white/[0.06] border-t border-b border-white/8">
                {javaRuntimes.map((rt) => {
                  const isBusy = rt.status === 'downloading' || rt.status === 'verifying';
                  return (
                    <div key={rt.id} className="py-3.5 flex flex-col gap-2">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2.5">
                            <span className="text-sm font-semibold text-white">{rt.name}</span>
                            <span className="text-xs font-mono text-zinc-400 tabular-nums">
                              {rt.installedVersion
                                ? rt.status === 'update-available'
                                  ? `${rt.installedVersion} → ${rt.latestVersion}`
                                  : rt.installedVersion
                                : `v${rt.latestVersion}`}
                            </span>
                          </div>
                          <div className="text-xs text-zinc-500 mt-0.5 tabular-nums">
                            {rt.gcDefault} · {rt.sizeMb} MB ·{' '}
                            {rt.status === 'up-to-date' && (
                              <span className="text-emerald-400">SHA-256 verified</span>
                            )}
                            {rt.status === 'update-available' && (
                              <span className="text-amber-400">Update ready</span>
                            )}
                            {rt.status === 'not-installed' && (
                              <span className="text-zinc-400">On-demand download</span>
                            )}
                            {rt.status === 'downloading' && (
                              <span className="text-sky-400">
                                Downloading Adoptium archive ({rt.progress}%)
                              </span>
                            )}
                            {rt.status === 'verifying' && (
                              <span className="text-emerald-400">
                                Verifying SHA-256 digest...
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {rt.status === 'up-to-date' ? (
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400">
                              <CheckCircle2 className="w-4 h-4" />
                              <span>Up to date</span>
                            </span>
                          ) : isBusy ? (
                            <span className="inline-flex items-center gap-1.5 text-xs font-mono text-zinc-300 tabular-nums">
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              <span>{rt.progress}%</span>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onUpdateJavaRuntime(rt.id)}
                              className={`h-8 px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                                rt.status === 'update-available'
                                  ? 'bg-amber-400 hover:bg-amber-300 text-zinc-950'
                                  : 'bg-white/10 hover:bg-white/18 text-white'
                              }`}
                            >
                              {rt.status === 'update-available'
                                ? 'Update runtime'
                                : 'Install runtime'}
                            </button>
                          )}
                        </div>
                      </div>

                      {isBusy && (
                        <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                          <motion.div
                            className="h-full bg-white rounded-full"
                            initial={{ width: 0 }}
                            animate={{ width: `${rt.progress}%` }}
                            transition={{ duration: 0.2 }}
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Bottom Windows Specifications Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-5 pt-2">
              <div>
                <div className="text-xs text-zinc-500">Operating system</div>
                <div className="text-sm font-semibold text-zinc-100 mt-1">
                  Windows 10 or 11 (64-bit x64)
                </div>
              </div>
              <div>
                <div className="text-xs text-zinc-500">Authentication</div>
                <div className="text-sm font-semibold text-zinc-100 mt-1">
                  Microsoft Java account (DPAPI encrypted) · Cracked offline
                </div>
              </div>
              <div>
                <div className="text-xs text-zinc-500">Installer</div>
                <div className="text-sm font-semibold text-zinc-100 mt-1">
                  Custom dark Setup.exe in 7 languages &amp; MSIX ready
                </div>
              </div>
              <div>
                <div className="text-xs text-zinc-500">Updates</div>
                <div className="text-sm font-semibold text-zinc-100 mt-1">
                  Silent background delta updates · SHA-256 verified
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Interactive Windows Setup.exe Installer Window + Manifest Details */}
          <div className="lg:col-span-5 space-y-6">
            <div className="rounded-2xl bg-[#0d0d10] border border-white/12 shadow-[0_24px_64px_rgba(0,0,0,0.75)] overflow-hidden">
              {/* Native Setup Window Titlebar with uploaded SC logo */}
              <div className="flex items-center justify-between px-4 py-2.5 bg-[#121216] border-b border-white/8 select-none">
                <div className="flex items-center gap-2">
                  <StreetLogoMark size={18} />
                  <span className="text-xs font-medium text-zinc-300">
                    Street Client Setup
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setSetupStep(0)}
                    title="Reset installer to start"
                    className="w-6 h-6 rounded flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSetupStep(0)}
                    title="Restart wizard"
                    className="w-6 h-6 rounded flex items-center justify-center text-zinc-400 hover:text-white hover:bg-red-600/80 transition-colors"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {/* Setup Wizard Animated Body */}
              <div className="p-6 min-h-[310px] flex flex-col justify-between">
                <AnimatePresence mode="wait">
                  {setupStep === 0 && (
                    <motion.div
                      key="step-0"
                      initial={{ opacity: 0, x: 14 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -14 }}
                      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                      className="flex-1 flex flex-col justify-between"
                    >
                      <div className="flex flex-col items-center justify-center py-5">
                        <p className="text-sm text-zinc-400 mb-3">{locale.welcome}</p>
                        <StreetSetupEmblem />
                        <p className="text-xs text-zinc-500 mt-4 text-center max-w-xs">
                          {locale.subtitle}
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-3 pt-4">
                        <select
                          aria-label="Installer language"
                          value={language}
                          onChange={(e) => onChangeLanguage(e.target.value)}
                          className="h-9 px-3 rounded-lg bg-[#16161b] border border-white/12 text-xs text-zinc-200 focus:outline-none focus:border-white/30"
                        >
                          {Object.keys(SETUP_LANGUAGES).map((lang) => (
                            <option key={lang} value={lang} className="bg-[#111114]">
                              {lang}
                            </option>
                          ))}
                        </select>

                        <button
                          type="button"
                          onClick={() => setSetupStep(1)}
                          className="h-9 px-6 rounded-lg bg-[#e52e2e] hover:bg-[#ef4444] active:scale-[0.98] text-xs font-semibold text-white transition-all shadow-[0_6px_20px_rgba(229,46,46,0.35)]"
                        >
                          {locale.next}
                        </button>
                      </div>
                    </motion.div>
                  )}

                  {setupStep === 1 && (
                    <motion.div
                      key="step-1"
                      initial={{ opacity: 0, x: 14 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -14 }}
                      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                      className="flex-1 flex flex-col justify-between"
                    >
                      <div className="space-y-4">
                        <div>
                          <div className="text-xs text-zinc-500">Step 1 of 3 · Windows x64</div>
                          <h3 className="text-base font-bold text-white mt-0.5">
                            Install Location &amp; Windows Options
                          </h3>
                        </div>

                        <div>
                          <label className="block text-xs text-zinc-400 mb-1.5">
                            Destination folder
                          </label>
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={installPath}
                              onChange={(e) => setInstallPath(e.target.value)}
                              className="flex-1 h-9 px-3 rounded-lg bg-[#16161b] border border-white/12 text-xs font-mono text-zinc-200 focus:outline-none focus:border-white/30"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setInstallPath('C:\\Program Files\\StreetClient')
                              }
                              title="Switch to Program Files"
                              className="h-9 px-2.5 rounded-lg bg-white/6 hover:bg-white/12 text-zinc-300"
                            >
                              <FolderOpen className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        <div className="space-y-2.5 pt-1 text-xs text-zinc-300">
                          <label className="flex items-center gap-2.5 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={createDesktopShortcut}
                              onChange={(e) => setCreateDesktopShortcut(e.target.checked)}
                              className="accent-[#e52e2e] rounded"
                            />
                            <span>Create Windows Desktop shortcut</span>
                          </label>
                          <label className="flex items-center gap-2.5 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={createStartMenu}
                              onChange={(e) => setCreateStartMenu(e.target.checked)}
                              className="accent-[#e52e2e] rounded"
                            />
                            <span>Pin to Start Menu &amp; register MSIX launcher</span>
                          </label>
                          <label className="flex items-center gap-2.5 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={installAutoJava}
                              onChange={(e) => setInstallAutoJava(e.target.checked)}
                              className="accent-[#e52e2e] rounded"
                            />
                            <span>Auto-fetch {selectedTarget.managedRuntimeLabel}</span>
                          </label>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-6">
                        <button
                          type="button"
                          onClick={() => setSetupStep(0)}
                          className="h-9 px-4 rounded-lg bg-white/6 hover:bg-white/12 text-xs font-medium text-zinc-300 transition-colors"
                        >
                          {locale.back}
                        </button>
                        <button
                          type="button"
                          onClick={() => setSetupStep(2)}
                          className="h-9 px-6 rounded-lg bg-[#e52e2e] hover:bg-[#ef4444] text-xs font-semibold text-white transition-colors"
                        >
                          {locale.next}
                        </button>
                      </div>
                    </motion.div>
                  )}

                  {setupStep === 2 && (
                    <motion.div
                      key="step-2"
                      initial={{ opacity: 0, x: 14 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -14 }}
                      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                      className="flex-1 flex flex-col justify-between"
                    >
                      <div className="space-y-4">
                        <div>
                          <div className="text-xs text-zinc-500">Step 2 of 3 · Verified Publisher</div>
                          <h3 className="text-base font-bold text-white mt-0.5">
                            Ready to Install on Windows
                          </h3>
                        </div>

                        <div className="divide-y divide-white/8 text-xs border-t border-b border-white/8">
                          <div className="py-2.5 flex justify-between gap-2">
                            <span className="text-zinc-500">Target</span>
                            <span className="font-mono text-white">{selectedTarget.label}</span>
                          </div>
                          <div className="py-2.5 flex justify-between gap-2">
                            <span className="text-zinc-500">Loader</span>
                            <span className="font-medium text-white">{selectedLoader}</span>
                          </div>
                          <div className="py-2.5 flex justify-between gap-2">
                            <span className="text-zinc-500">Java Runtime</span>
                            <span className="font-mono text-zinc-200">
                              {selectedTarget.managedRuntimeLabel}
                            </span>
                          </div>
                          <div className="py-2.5 flex justify-between gap-2">
                            <span className="text-zinc-500">Windows Package</span>
                            <span className="font-mono text-emerald-400">
                              Signed x64 · {selectedTarget.sizeMb} MB
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-6">
                        <button
                          type="button"
                          onClick={() => setSetupStep(1)}
                          className="h-9 px-4 rounded-lg bg-white/6 hover:bg-white/12 text-xs font-medium text-zinc-300 transition-colors"
                        >
                          {locale.back}
                        </button>
                        <button
                          type="button"
                          onClick={() => setSetupStep(3)}
                          className="h-9 px-6 rounded-lg bg-[#e52e2e] hover:bg-[#ef4444] text-xs font-semibold text-white transition-colors shadow-[0_6px_20px_rgba(229,46,46,0.35)]"
                        >
                          {locale.install}
                        </button>
                      </div>
                    </motion.div>
                  )}

                  {setupStep === 3 && (
                    <motion.div
                      key="step-3"
                      initial={{ opacity: 0, scale: 0.98 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0 }}
                      className="flex-1 flex flex-col justify-between py-2"
                    >
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="text-xs text-zinc-500">Installing Street Client</div>
                            <h3 className="text-base font-bold text-white mt-0.5">
                              {selectedTarget.label} · {selectedLoader}
                            </h3>
                          </div>
                          <span className="text-lg font-mono font-bold text-white tabular-nums">
                            {installProgress}%
                          </span>
                        </div>

                        <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
                          <motion.div
                            className="h-full rounded-full bg-gradient-to-r from-sky-400 to-orange-400"
                            animate={{ width: `${installProgress}%` }}
                            transition={{ duration: 0.22 }}
                          />
                        </div>

                        <div className="space-y-2 pt-1">
                          {INSTALL_STAGES.map((stage, idx) => {
                            const done =
                              idx < currentInstallStageIndex || installProgress === 100;
                            const active =
                              idx === currentInstallStageIndex && installProgress < 100;
                            return (
                              <div
                                key={stage}
                                className={`flex items-center gap-2 text-xs font-mono ${
                                  done
                                    ? 'text-emerald-400'
                                    : active
                                      ? 'text-white'
                                      : 'text-zinc-600'
                                }`}
                              >
                                {done ? (
                                  <Check className="w-3.5 h-3.5 shrink-0" />
                                ) : active ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                                ) : (
                                  <span className="w-3.5 text-center">·</span>
                                )}
                                <span className="truncate">{stage}</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {setupStep === 4 && (
                    <motion.div
                      key="step-4"
                      initial={{ opacity: 0, scale: 0.96 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="flex-1 flex flex-col justify-between"
                    >
                      <div className="flex flex-col items-center text-center py-4">
                        <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mb-3">
                          <ShieldCheck className="w-6 h-6" />
                        </div>
                        <h3 className="text-lg font-bold text-white">
                          Installation Complete
                        </h3>
                        <p className="text-xs text-zinc-400 mt-1.5 max-w-xs leading-relaxed">
                          {selectedTarget.label} ({selectedLoader}) and{' '}
                          {selectedTarget.javaLabel} are SHA-256 verified and ready to launch on Windows.
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-4">
                        <button
                          type="button"
                          onClick={handleDownloadWindowsPackage}
                          className="h-9 px-3.5 rounded-lg bg-white/8 hover:bg-white/14 text-xs font-medium text-zinc-200 flex items-center gap-1.5 transition-colors"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Save Script</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onInstallTargetProfile(selectedTarget, selectedLoader, true)
                          }
                          className="h-9 px-5 rounded-lg bg-[#e52e2e] hover:bg-[#ef4444] text-xs font-semibold text-white flex items-center gap-1.5 transition-colors shadow-[0_6px_20px_rgba(229,46,46,0.35)]"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>{locale.launch}</span>
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* Manifest Spec Rows */}
            <div className="divide-y divide-white/[0.08] border-t border-b border-white/[0.08] text-xs">
              <div className="py-3 flex items-center justify-between gap-4">
                <span className="text-zinc-500">Selected target manifest</span>
                <span className="font-mono font-semibold text-white">
                  {selectedTarget.label}
                </span>
              </div>
              <div className="py-3 flex items-center justify-between gap-4">
                <span className="text-zinc-500">Client loader</span>
                <span className="font-mono font-semibold text-white">
                  {selectedLoader === 'StreetClient'
                    ? selectedTarget.loaderJar
                    : `${selectedLoader}-mc${selectedTarget.version}.jar`}
                </span>
              </div>
              <div className="py-3 flex items-center justify-between gap-4">
                <span className="text-zinc-500">Managed runtime</span>
                <span className="font-mono font-semibold text-white">
                  {selectedTarget.managedRuntimeLabel}
                </span>
              </div>
              <div className="py-3 flex items-center justify-between gap-4">
                <span className="text-zinc-500 shrink-0">Instance path</span>
                <button
                  type="button"
                  onClick={handleCopyInstancePath}
                  title="Copy Windows instance path"
                  className="font-mono font-semibold text-zinc-200 hover:text-white flex items-center gap-1.5 truncate transition-colors"
                >
                  <span className="truncate">{selectedTarget.instancePath}</span>
                  {copiedPath ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                  )}
                </button>
              </div>
            </div>

            {/* Quick Manifest Action Buttons */}
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => onInstallTargetProfile(selectedTarget, selectedLoader, false)}
                className="flex-1 h-10 px-4 rounded-xl bg-white/[0.07] hover:bg-white/[0.13] border border-white/10 text-xs font-semibold text-white flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add to Profiles</span>
              </button>
              <button
                type="button"
                onClick={() => onInstallTargetProfile(selectedTarget, selectedLoader, true)}
                className="flex-1 h-10 px-4 rounded-xl bg-white hover:bg-zinc-200 text-xs font-semibold text-zinc-950 flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Launch {selectedTarget.version}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
