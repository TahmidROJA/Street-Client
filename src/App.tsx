import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useMotionValue,
  useSpring,
} from 'framer-motion';
import { CheckCircle2, Download, Minimize2, X } from 'lucide-react';
import { AccountsView } from './components/AccountsView';
import { StreetLogoMark } from './components/BrandMark';
import { ChangelogModal } from './components/ChangelogModal';
import { ConsoleDrawer } from './components/ConsoleDrawer';
import { HomeView } from './components/HomeView';
import { InstallJavaView } from './components/InstallJavaView';
import { ModsView } from './components/ModsView';
import { ProfilesView } from './components/ProfilesView';
import { SettingsView } from './components/SettingsView';
import { SkinsView } from './components/SkinsView';
import { TopBar } from './components/TopBar';
import {
  BUILTIN_WALLPAPERS,
  CAPE_CATALOG,
  INITIAL_ACCOUNTS,
  INITIAL_JAVA_RUNTIMES,
  INITIAL_LOGS,
  INITIAL_PROFILES,
  INITIAL_SETTINGS,
  INITIAL_SKINS,
  MINECRAFT_TARGETS,
  MOD_CATALOG,
} from './data/defaults';
import {
  Account,
  ConsoleLog,
  GameProfile,
  JavaRuntime,
  LauncherSettings,
  LauncherTab,
  LaunchState,
  LoaderType,
  MinecraftTarget,
  SkinItem,
  WallpaperItem,
} from './types/launcher';

const STORAGE_KEY = 'street_client_state_v1';

interface PersistedState {
  profiles: GameProfile[];
  activeProfileId: string;
  accounts: Account[];
  activeAccountId: string;
  javaRuntimes: JavaRuntime[];
  skins: SkinItem[];
  settings: LauncherSettings;
}

function loadState(): PersistedState | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    if (!parsed.profiles?.length || !parsed.accounts?.length) return null;
    return {
      profiles: parsed.profiles,
      activeProfileId: parsed.activeProfileId ?? parsed.profiles[0].id,
      accounts: parsed.accounts,
      activeAccountId: parsed.activeAccountId ?? parsed.accounts[0].id,
      javaRuntimes: parsed.javaRuntimes?.length
        ? parsed.javaRuntimes.map((rt) => ({
            ...rt,
            // Recover from interrupted downloads on reload
            status:
              rt.status === 'downloading' || rt.status === 'verifying'
                ? rt.installedVersion
                  ? 'update-available'
                  : 'not-installed'
                : rt.status,
            progress: rt.status === 'up-to-date' ? 100 : 0,
          }))
        : INITIAL_JAVA_RUNTIMES,
      skins: parsed.skins?.length ? parsed.skins : INITIAL_SKINS,
      settings: { ...INITIAL_SETTINGS, ...(parsed.settings ?? {}) },
    };
  } catch {
    return null;
  }
}

function nowTime(): string {
  return new Date().toLocaleTimeString('en-US', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export default function App() {
  const initial = useMemo(() => loadState(), []);

  const [activeTab, setActiveTab] = useState<LauncherTab>('home');
  const [profiles, setProfiles] = useState<GameProfile[]>(
    () => initial?.profiles ?? INITIAL_PROFILES
  );
  const [activeProfileId, setActiveProfileId] = useState<string>(
    () => initial?.activeProfileId ?? INITIAL_PROFILES[0].id
  );
  const [accounts, setAccounts] = useState<Account[]>(
    () => initial?.accounts ?? INITIAL_ACCOUNTS
  );
  const [activeAccountId, setActiveAccountId] = useState<string>(
    () => initial?.activeAccountId ?? INITIAL_ACCOUNTS[0].id
  );
  const [javaRuntimes, setJavaRuntimes] = useState<JavaRuntime[]>(
    () => initial?.javaRuntimes ?? INITIAL_JAVA_RUNTIMES
  );
  const [skins, setSkins] = useState<SkinItem[]>(
    () => initial?.skins ?? INITIAL_SKINS
  );
  const [settings, setSettings] = useState<LauncherSettings>(
    () => initial?.settings ?? INITIAL_SETTINGS
  );

  const [selectedTargetId, setSelectedTargetId] = useState<string>(MINECRAFT_TARGETS[0].id);
  const [logs, setLogs] = useState<ConsoleLog[]>(INITIAL_LOGS);
  const [consoleOpen, setConsoleOpen] = useState(false);
  const [changelogOpen, setChangelogOpen] = useState(false);
  const [checkingJava, setCheckingJava] = useState(false);
  const [serverCopied, setServerCopied] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [exitModalOpen, setExitModalOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [launchState, setLaunchState] = useState<LaunchState>({
    phase: 'idle',
    progress: 0,
    detail: '',
    startedAt: null,
    profileId: null,
  });

  const toastTimeoutRef = useRef<number | null>(null);
  const launchTimersRef = useRef<number[]>([]);

  // Subtle mouse parallax for Home wallpaper
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const smoothX = useSpring(rawX, { stiffness: 120, damping: 24 });
  const smoothY = useSpring(rawY, { stiffness: 120, damping: 24 });

  // Persist launcher state
  useEffect(() => {
    try {
      const payload: PersistedState = {
        profiles,
        activeProfileId,
        accounts,
        activeAccountId,
        javaRuntimes,
        skins,
        settings,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors (e.g. very large custom wallpaper)
    }
  }, [profiles, activeProfileId, accounts, activeAccountId, javaRuntimes, skins, settings]);

  useEffect(() => {
    return () => {
      launchTimersRef.current.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimeoutRef.current) window.clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  const addLog = useCallback((level: ConsoleLog['level'], message: string) => {
    setLogs((prev) => [
      ...prev.slice(-199),
      {
        id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: nowTime(),
        level,
        message,
      },
    ]);
  }, []);

  const allWallpapers = useMemo<WallpaperItem[]>(
    () => [...BUILTIN_WALLPAPERS, ...settings.customWallpapers],
    [settings.customWallpapers]
  );

  const activeWallpaper = useMemo(
    () => allWallpapers.find((w) => w.id === settings.wallpaperId) ?? BUILTIN_WALLPAPERS[0],
    [allWallpapers, settings.wallpaperId]
  );

  const activeProfile = useMemo(
    () => profiles.find((p) => p.id === activeProfileId) ?? profiles[0],
    [profiles, activeProfileId]
  );

  const activeAccount = useMemo(
    () => accounts.find((a) => a.id === activeAccountId) ?? accounts[0],
    [accounts, activeAccountId]
  );

  const activeJava = useMemo(
    () => javaRuntimes.find((j) => j.id === activeProfile.javaId) ?? javaRuntimes[0],
    [javaRuntimes, activeProfile.javaId]
  );

  const javaUpdateCount = useMemo(
    () => javaRuntimes.filter((j) => j.status === 'update-available').length,
    [javaRuntimes]
  );

  // Auto-Java runtime updater
  const updateJavaRuntime = useCallback(
    (runtimeId: string): Promise<void> => {
      return new Promise((resolve) => {
        const targetRt = javaRuntimes.find((j) => j.id === runtimeId);
        if (!targetRt || targetRt.status === 'downloading' || targetRt.status === 'verifying') {
          resolve();
          return;
        }

        addLog(
          'JAVA',
          `Fetching ${targetRt.name} ${targetRt.latestVersion} (${targetRt.sizeMb} MB) from Adoptium API...`
        );

        setJavaRuntimes((prev) =>
          prev.map((j) =>
            j.id === runtimeId ? { ...j, status: 'downloading', progress: 8 } : j
          )
        );

        let pct = 8;
        const interval = window.setInterval(() => {
          pct = Math.min(92, pct + Math.floor(Math.random() * 16) + 12);
          setJavaRuntimes((prev) =>
            prev.map((j) => (j.id === runtimeId ? { ...j, progress: pct } : j))
          );

          if (pct >= 92) {
            window.clearInterval(interval);
            setJavaRuntimes((prev) =>
              prev.map((j) =>
                j.id === runtimeId ? { ...j, status: 'verifying', progress: 96 } : j
              )
            );
            addLog('JAVA', `Verifying SHA-256 digest (${targetRt.sha256.slice(0, 16)}...)`);

            window.setTimeout(() => {
              setJavaRuntimes((prev) =>
                prev.map((j) =>
                  j.id === runtimeId
                    ? {
                        ...j,
                        installedVersion: j.latestVersion,
                        status: 'up-to-date',
                        progress: 100,
                        lastChecked: 'Just now',
                      }
                    : j
                )
              );
              addLog(
                'JAVA',
                `${targetRt.name} ${targetRt.latestVersion} installed and verified.`
              );
              showToast(`${targetRt.name} updated to ${targetRt.latestVersion}`);
              resolve();
            }, 520);
          }
        }, 240);
      });
    },
    [javaRuntimes, addLog, showToast]
  );

  const handleCheckJavaUpdates = useCallback(() => {
    setCheckingJava(true);
    addLog('JAVA', 'Checking Eclipse Adoptium Temurin release index...');
    window.setTimeout(() => {
      setCheckingJava(false);
      setJavaRuntimes((prev) =>
        prev.map((j) => ({ ...j, lastChecked: 'Just now' }))
      );
      const pending = javaRuntimes.filter((j) => j.status === 'update-available').length;
      if (pending > 0) {
        addLog('WARN', `${pending} Adoptium runtime update available.`);
        showToast(`${pending} Auto-Java update available`);
      } else {
        addLog('JAVA', 'All installed Adoptium Temurin runtimes are up to date.');
        showToast('All Auto-Java runtimes are up to date');
      }
    }, 850);
  }, [addLog, javaRuntimes, showToast]);

  const handleUpdateAllJava = useCallback(() => {
    javaRuntimes
      .filter((j) => j.status === 'update-available')
      .forEach((j) => {
        void updateJavaRuntime(j.id);
      });
  }, [javaRuntimes, updateJavaRuntime]);

  // Launch Game Pipeline
  const launchProfileById = useCallback(
    async (profileId: string) => {
      const prof = profiles.find((p) => p.id === profileId) ?? activeProfile;
      if (!prof) return;
      if (launchState.phase !== 'idle' && launchState.phase !== 'running') return;

      setActiveProfileId(prof.id);
      setActiveTab('home');

      launchTimersRef.current.forEach((t) => window.clearTimeout(t));
      launchTimersRef.current = [];

      const rt = javaRuntimes.find((j) => j.id === prof.javaId) ?? javaRuntimes[0];

      addLog(
        'INFO',
        `Preparing launch: ${prof.name} (Minecraft ${prof.version} · ${prof.loader}) as ${activeAccount.username} [${activeAccount.type === 'microsoft' ? 'Microsoft' : 'Cracked'}]`
      );

      setLaunchState({
        phase: 'checking-java',
        progress: 14,
        detail: `Checking ${rt.name} runtime...`,
        startedAt: null,
        profileId: prof.id,
      });

      // Step 1: Auto-Java update if needed and enabled
      if (
        (rt.status === 'update-available' && settings.autoJavaUpdate) ||
        rt.status === 'not-installed'
      ) {
        setLaunchState({
          phase: 'updating-java',
          progress: 28,
          detail: `Auto-updating ${rt.name} (${rt.latestVersion})...`,
          startedAt: null,
          profileId: prof.id,
        });
        await updateJavaRuntime(rt.id);
      } else {
        await new Promise((r) => {
          const t = window.setTimeout(r, 420);
          launchTimersRef.current.push(t);
        });
      }

      // Step 2: Fetch & SHA-256 verify loader JAR
      setLaunchState({
        phase: 'fetching-jar',
        progress: 56,
        detail: `Verifying ${prof.loader}-mc${prof.version}.jar (SHA-256)...`,
        startedAt: null,
        profileId: prof.id,
      });
      addLog('SYNC', `SHA-256 verified ${prof.loader}-mc${prof.version}.jar`);

      await new Promise((r) => {
        const t = window.setTimeout(r, 560);
        launchTimersRef.current.push(t);
      });

      // Step 3: Sync mods
      setLaunchState({
        phase: 'syncing-mods',
        progress: 80,
        detail: `Loading ${prof.modIds.length} active mods & ${prof.gcProfile}...`,
        startedAt: null,
        profileId: prof.id,
      });
      addLog(
        'JAVA',
        `JVM args: -Xmx${prof.ramGb}G -Xms${Math.max(2, Math.floor(prof.ramGb / 2))}G ${prof.jvmArgs}`
      );

      await new Promise((r) => {
        const t = window.setTimeout(r, 520);
        launchTimersRef.current.push(t);
      });

      // Step 4: Spawn Windows process
      setLaunchState({
        phase: 'launching',
        progress: 96,
        detail: `Starting Minecraft ${prof.version} window (${prof.resolution})...`,
        startedAt: null,
        profileId: prof.id,
      });

      await new Promise((r) => {
        const t = window.setTimeout(r, 450);
        launchTimersRef.current.push(t);
      });

      const nowStamp = Date.now();
      setLaunchState({
        phase: 'running',
        progress: 100,
        detail: `Running ${prof.name} as ${activeAccount.username}`,
        startedAt: nowStamp,
        profileId: prof.id,
      });

      setProfiles((prev) =>
        prev.map((p) => (p.id === prof.id ? { ...p, lastPlayed: 'Just now' } : p))
      );

      addLog(
        'GAME',
        `Street Client ${prof.version} launched successfully! Connected auth: ${activeAccount.username} (${activeAccount.uuid.slice(0, 8)}...)`
      );
      showToast(`${prof.name} is now running`);

      if (settings.closeOnLaunch) {
        setMinimized(true);
      }
    },
    [
      profiles,
      activeProfile,
      launchState.phase,
      javaRuntimes,
      activeAccount,
      settings.autoJavaUpdate,
      settings.closeOnLaunch,
      addLog,
      updateJavaRuntime,
      showToast,
    ]
  );

  const handleStopGame = useCallback(() => {
    launchTimersRef.current.forEach((t) => window.clearTimeout(t));
    launchTimersRef.current = [];
    addLog('GAME', `Minecraft process terminated cleanly (exit code 0).`);
    setLaunchState({
      phase: 'idle',
      progress: 0,
      detail: '',
      startedAt: null,
      profileId: null,
    });
    showToast('Game session closed');
  }, [addLog, showToast]);

  // Wallpaper upload handler
  const handleUploadWallpaper = useCallback(
    (file: File) => {
      if (!file.type.startsWith('image/')) {
        showToast('Please select a valid image file');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result !== 'string') return;
        const wp: WallpaperItem = {
          id: `custom-wp-${Date.now()}`,
          name: file.name.replace(/\.[^.]+$/, '').slice(0, 22) || 'Custom Wallpaper',
          subtitle: 'Custom upload',
          url: reader.result,
          isCustom: true,
        };
        setSettings((prev) => ({
          ...prev,
          wallpaperId: wp.id,
          customWallpapers: [...prev.customWallpapers, wp],
        }));
        addLog('INFO', `Applied custom wallpaper "${wp.name}".`);
        showToast(`Wallpaper "${wp.name}" applied`);
      };
      reader.readAsDataURL(file);
    },
    [addLog, showToast]
  );

  const handleDeleteCustomWallpaper = useCallback((id: string) => {
    setSettings((prev) => {
      const remaining = prev.customWallpapers.filter((w) => w.id !== id);
      return {
        ...prev,
        customWallpapers: remaining,
        wallpaperId: prev.wallpaperId === id ? BUILTIN_WALLPAPERS[0].id : prev.wallpaperId,
      };
    });
    showToast('Custom wallpaper removed');
  }, [showToast]);

  // Profile actions
  const handleSaveProfile = useCallback(
    (profile: GameProfile) => {
      setProfiles((prev) => {
        const exists = prev.some((p) => p.id === profile.id);
        return exists
          ? prev.map((p) => (p.id === profile.id ? profile : p))
          : [profile, ...prev];
      });
      setActiveProfileId(profile.id);
      addLog('INFO', `Saved profile "${profile.name}" (Minecraft ${profile.version}).`);
      showToast(`Saved "${profile.name}"`);
    },
    [addLog, showToast]
  );

  const handleDuplicateProfile = useCallback(
    (id: string) => {
      const src = profiles.find((p) => p.id === id);
      if (!src) return;
      const copy: GameProfile = {
        ...src,
        id: `profile-${Date.now()}`,
        name: `${src.name} Copy`,
        lastPlayed: 'Never',
        playtimeHours: 0,
      };
      setProfiles((prev) => [copy, ...prev]);
      showToast(`Duplicated "${src.name}"`);
    },
    [profiles, showToast]
  );

  const handleDeleteProfile = useCallback(
    (id: string) => {
      if (profiles.length <= 1) return;
      const next = profiles.filter((p) => p.id !== id);
      setProfiles(next);
      if (activeProfileId === id) {
        setActiveProfileId(next[0].id);
      }
      showToast('Profile deleted');
    },
    [profiles, activeProfileId, showToast]
  );

  const handleInstallTargetProfile = useCallback(
    (target: MinecraftTarget, loader: LoaderType, autoLaunch = false) => {
      const existing = profiles.find(
        (p) => p.version === target.version && p.loader === loader
      );
      if (existing) {
        setActiveProfileId(existing.id);
        showToast(`Selected ${existing.name}`);
        if (autoLaunch) {
          void launchProfileById(existing.id);
        } else {
          setActiveTab('profiles');
        }
        return;
      }

      const created: GameProfile = {
        id: `profile-${Date.now()}`,
        name: `${loader === 'StreetClient' ? 'Street Client' : loader} ${target.version}`,
        version: target.version,
        loader,
        ramGb: settings.defaultRamGb,
        javaId: target.javaId,
        gcProfile: target.gcProfile,
        resolution: '1920 × 1080',
        jvmArgs:
          target.gcProfile === 'Generational ZGC'
            ? '-XX:+UseZGC -XX:+ZGenerational -XX:+AlwaysPreTouch'
            : '-XX:+UseG1GC -XX:MaxGCPauseMillis=20',
        lastPlayed: 'Never',
        playtimeHours: 0,
        modIds:
          loader === 'Vanilla'
            ? []
            : ['mod-fps', 'mod-keystrokes', 'mod-togglesprint', 'mod-sodium'],
        serverAddress: settings.featuredServer,
      };

      setProfiles((prev) => [created, ...prev]);
      setActiveProfileId(created.id);
      addLog('SYNC', `Created profile "${created.name}" from target manifest ${target.label}.`);
      showToast(`Added "${created.name}"`);

      if (autoLaunch) {
        void launchProfileById(created.id);
      } else {
        setActiveTab('profiles');
      }
    },
    [
      profiles,
      settings.defaultRamGb,
      settings.featuredServer,
      addLog,
      showToast,
      launchProfileById,
    ]
  );

  // Mod actions
  const handleToggleMod = useCallback(
    (profileId: string, modId: string) => {
      const mod = MOD_CATALOG.find((m) => m.id === modId);
      setProfiles((prev) =>
        prev.map((p) => {
          if (p.id !== profileId) return p;
          const exists = p.modIds.includes(modId);
          const nextIds = exists
            ? p.modIds.filter((id) => id !== modId)
            : [...p.modIds, modId];
          if (mod) {
            addLog(
              'SYNC',
              `${exists ? 'Disabled' : 'Enabled'} ${mod.name} on "${p.name}".`
            );
          }
          return { ...p, modIds: nextIds };
        })
      );
    },
    [addLog]
  );

  const handleApplyModPreset = useCallback(
    (profileId: string, modIds: string[], label: string) => {
      setProfiles((prev) =>
        prev.map((p) => (p.id === profileId ? { ...p, modIds } : p))
      );
      addLog('SYNC', `Applied "${label}" mod preset (${modIds.length} modules).`);
      showToast(`Applied ${label} preset`);
    },
    [addLog, showToast]
  );

  // Account actions
  const handleAddAccount = useCallback(
    (account: Account) => {
      setAccounts((prev) => [account, ...prev]);
      setActiveAccountId(account.id);
      addLog(
        'INFO',
        `Added ${account.type === 'microsoft' ? 'Microsoft' : 'Cracked/Offline'} account "${account.username}".`
      );
      showToast(`Signed in as ${account.username}`);
    },
    [addLog, showToast]
  );

  const handleRemoveAccount = useCallback(
    (id: string) => {
      if (accounts.length <= 1) return;
      const next = accounts.filter((a) => a.id !== id);
      setAccounts(next);
      if (activeAccountId === id) {
        setActiveAccountId(next[0].id);
      }
      showToast('Account removed');
    },
    [accounts, activeAccountId, showToast]
  );

  const handleCopyServer = useCallback(() => {
    navigator.clipboard?.writeText(settings.featuredServer).catch(() => {});
    setServerCopied(true);
    showToast(`Copied ${settings.featuredServer}`);
    window.setTimeout(() => setServerCopied(false), 1800);
  }, [settings.featuredServer, showToast]);

  const handleConsoleCommand = useCallback(
    (rawCmd: string) => {
      const cmd = rawCmd.trim().toLowerCase();
      addLog('INFO', `> ${rawCmd}`);
      if (cmd === 'help') {
        addLog('INFO', 'Commands: help, java -version, status, launch, stop, clear');
      } else if (cmd === 'java -version' || cmd === 'java') {
        addLog(
          'JAVA',
          `${activeJava.name} ${activeJava.installedVersion ?? activeJava.latestVersion} (${activeJava.gcDefault})`
        );
      } else if (cmd === 'status') {
        addLog(
          'INFO',
          `Profile: ${activeProfile.name} | Account: ${activeAccount.username} (${activeAccount.type}) | State: ${launchState.phase}`
        );
      } else if (cmd === 'launch') {
        void launchProfileById(activeProfile.id);
      } else if (cmd === 'stop') {
        handleStopGame();
      } else if (cmd === 'clear') {
        setLogs([]);
      } else {
        addLog('WARN', `Unknown command "${rawCmd}". Type "help" for available commands.`);
      }
    },
    [
      addLog,
      activeJava,
      activeProfile,
      activeAccount,
      launchState.phase,
      launchProfileById,
      handleStopGame,
    ]
  );

  // Skin System handlers
  const handleApplySkinToAccount = useCallback(
    (skin: SkinItem) => {
      const capeLabel = CAPE_CATALOG.find((c) => c.id === skin.capeId)?.name;
      setAccounts((prev) =>
        prev.map((acc) =>
          acc.id === activeAccount.id
            ? {
                ...acc,
                activeSkinId: skin.id,
                skinPrimary: skin.accentColor,
                skinAccent: skin.hairColor,
                eyeColor: skin.eyeColor,
                customHeadUrl: skin.customHeadUrl,
                cape: skin.capeId === 'none' ? undefined : capeLabel,
              }
            : acc
        )
      );
      addLog(
        'SYNC',
        `Equipped skin "${skin.name}" (${skin.model}${skin.capeId !== 'none' ? ` · ${capeLabel}` : ''}) on ${activeAccount.username}.`
      );
      showToast(`Applied "${skin.name}" to ${activeAccount.username}`);
    },
    [activeAccount.id, activeAccount.username, addLog, showToast]
  );

  const handleAddSkin = useCallback(
    (skin: SkinItem) => {
      setSkins((prev) => [skin, ...prev]);
      addLog('INFO', `Saved skin "${skin.name}" to Street Client wardrobe.`);
    },
    [addLog]
  );

  const handleUpdateSkin = useCallback((skin: SkinItem) => {
    setSkins((prev) => prev.map((s) => (s.id === skin.id ? skin : s)));
  }, []);

  const handleDeleteSkin = useCallback(
    (id: string) => {
      setSkins((prev) => prev.filter((s) => s.id !== id));
      showToast('Custom skin deleted');
    },
    [showToast]
  );

  const handleResetAll = useCallback(() => {
    window.localStorage.removeItem(STORAGE_KEY);
    setProfiles(INITIAL_PROFILES);
    setActiveProfileId(INITIAL_PROFILES[0].id);
    setAccounts(INITIAL_ACCOUNTS);
    setActiveAccountId(INITIAL_ACCOUNTS[0].id);
    setJavaRuntimes(INITIAL_JAVA_RUNTIMES);
    setSkins(INITIAL_SKINS);
    setSettings(INITIAL_SETTINGS);
    setLogs(INITIAL_LOGS);
    showToast('Street Client reset to defaults');
  }, [showToast]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!settings.wallpaperParallax || activeTab !== 'home') {
      rawX.set(0);
      rawY.set(0);
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    rawX.set(-nx * 18);
    rawY.set(-ny * 12);
  };

  return (
    <MotionConfig reducedMotion="user">
      <div
        className={`relative h-screen w-screen overflow-hidden bg-[#050507] flex items-center justify-center transition-all duration-300 ${
          settings.windowedFrame ? 'p-4 sm:p-7' : 'p-0'
        }`}
      >
        {/* Subtle ambient desktop backdrop when in Windows Framed Mode or Minimized */}
        {(settings.windowedFrame || minimized) && (
          <div
            className="absolute inset-0 bg-cover bg-center opacity-25 blur-2xl scale-110 pointer-events-none"
            style={{ backgroundImage: `url(${activeWallpaper.url})` }}
          />
        )}

        {/* Minimized Windows Taskbar Dock */}
        <AnimatePresence>
          {minimized && (
            <motion.div
              initial={{ opacity: 0, y: 24, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.94 }}
              transition={{ type: 'spring', stiffness: 360, damping: 28 }}
              className="relative z-40 flex flex-col items-center gap-6"
            >
              <div className="text-center space-y-2">
                <p className="text-xs font-mono text-zinc-400">
                  Street Client minimized to Windows taskbar
                </p>
                {launchState.phase === 'running' && (
                  <p className="text-xs text-emerald-400">
                    {activeProfile.name} is running in background
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => setMinimized(false)}
                className="flex items-center gap-3 px-5 py-3 rounded-2xl bg-[#111114]/95 hover:bg-[#19191f] border border-white/15 shadow-[0_20px_50px_rgba(0,0,0,0.75)] transition-colors"
              >
                <StreetLogoMark size={26} />
                <div className="text-left">
                  <div className="text-sm font-bold text-white">Restore Street Client</div>
                  <div className="text-[11px] text-zinc-400">
                    {activeProfile.name} · {activeAccount.username}
                  </div>
                </div>
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main Windows Launcher Window */}
        <AnimatePresence>
          {!minimized && (
            <motion.main
              key="launcher-window"
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94, y: 24 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              onMouseMove={handleMouseMove}
              className={`relative w-full h-full flex flex-col overflow-hidden bg-[#09090b] ${
                settings.windowedFrame
                  ? 'max-w-[1380px] max-h-[860px] rounded-2xl border border-white/15 shadow-[0_32px_90px_rgba(0,0,0,0.85)]'
                  : 'rounded-none'
              }`}
            >
              {/* Full-bleed Animated Background Wallpaper Layer */}
              <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <AnimatePresence mode="sync">
                  <motion.div
                    key={activeWallpaper.id}
                    initial={{ opacity: 0, scale: 1.06 }}
                    animate={{ opacity: 1, scale: 1.04 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                    style={{
                      x: settings.wallpaperParallax && activeTab === 'home' ? smoothX : 0,
                      y: settings.wallpaperParallax && activeTab === 'home' ? smoothY : 0,
                      filter:
                        activeTab === 'home'
                          ? `blur(${settings.wallpaperBlur}px)`
                          : 'blur(22px)',
                    }}
                    className="absolute -inset-4"
                  >
                    <img
                      src={activeWallpaper.url}
                      alt={activeWallpaper.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </motion.div>
                </AnimatePresence>

                {/* Dynamic Scrim: Cinematic vignette on Home; deep obsidian studio backdrop on secondary tabs */}
                <div
                  className="absolute inset-0 transition-opacity duration-300"
                  style={{
                    background:
                      activeTab === 'home'
                        ? `linear-gradient(180deg, rgba(9,9,11,0.45) 0%, rgba(9,9,11,${
                            settings.wallpaperDim / 180
                          }) 42%, rgba(9,9,11,${Math.min(
                            0.94,
                            settings.wallpaperDim / 100 + 0.48
                          )}) 100%)`
                        : 'rgba(9, 9, 11, 0.91)',
                  }}
                />
              </div>

              {/* Top Navigation Bar */}
              <TopBar
                activeTab={activeTab}
                onSelectTab={setActiveTab}
                activeAccount={activeAccount}
                accounts={accounts}
                onSwitchAccount={(id) => {
                  const chosen = accounts.find((a) => a.id === id);
                  setActiveAccountId(id);
                  if (chosen) {
                    addLog('INFO', `Switched active account to ${chosen.username}.`);
                    showToast(`Active account: ${chosen.username}`);
                  }
                }}
                featuredServer={settings.featuredServer}
                onCopyServer={handleCopyServer}
                serverCopied={serverCopied}
                javaUpdateCount={javaUpdateCount}
                windowedFrame={settings.windowedFrame}
                onMinimize={() => setMinimized(true)}
                onToggleMaximize={() =>
                  setSettings((prev) => ({
                    ...prev,
                    windowedFrame: !prev.windowedFrame,
                  }))
                }
                onRequestClose={() => setExitModalOpen(true)}
              />

              {/* Active View Content */}
              <div className="relative z-10 flex-1 flex flex-col min-h-0 overflow-hidden">
                <AnimatePresence mode="wait">
                  {activeTab === 'home' && (
                    <HomeView
                      key="tab-home"
                      activeProfile={activeProfile}
                      profiles={profiles}
                      onSelectProfile={(id) => {
                        setActiveProfileId(id);
                        const p = profiles.find((pr) => pr.id === id);
                        if (p) showToast(`Selected ${p.name}`);
                      }}
                      activeJava={activeJava}
                      launchState={launchState}
                      onLaunchGame={() => void launchProfileById(activeProfile.id)}
                      onStopGame={handleStopGame}
                      onOpenTab={setActiveTab}
                      onToggleConsole={() => setConsoleOpen((o) => !o)}
                      wallpapers={allWallpapers}
                      activeWallpaper={activeWallpaper}
                      onSelectWallpaper={(id) => {
                        setSettings((prev) => ({ ...prev, wallpaperId: id }));
                        const wp = allWallpapers.find((w) => w.id === id);
                        if (wp) showToast(`Wallpaper: ${wp.name}`);
                      }}
                      onUploadWallpaper={handleUploadWallpaper}
                      settings={settings}
                    />
                  )}

                  {activeTab === 'profiles' && (
                    <ProfilesView
                      key="tab-profiles"
                      profiles={profiles}
                      activeProfileId={activeProfile.id}
                      targets={MINECRAFT_TARGETS}
                      javaRuntimes={javaRuntimes}
                      onSelectProfile={setActiveProfileId}
                      onLaunchProfile={(id) => void launchProfileById(id)}
                      onSaveProfile={handleSaveProfile}
                      onDuplicateProfile={handleDuplicateProfile}
                      onDeleteProfile={handleDeleteProfile}
                      onOpenModsForProfile={(id) => {
                        setActiveProfileId(id);
                        setActiveTab('mods');
                      }}
                    />
                  )}

                  {activeTab === 'skins' && (
                    <SkinsView
                      key="tab-skins"
                      skins={skins}
                      activeAccount={activeAccount}
                      onApplySkinToAccount={handleApplySkinToAccount}
                      onAddSkin={handleAddSkin}
                      onUpdateSkin={handleUpdateSkin}
                      onDeleteSkin={handleDeleteSkin}
                    />
                  )}

                  {activeTab === 'install' && (
                    <InstallJavaView
                      key="tab-install"
                      targets={MINECRAFT_TARGETS}
                      selectedTargetId={selectedTargetId}
                      onSelectTarget={setSelectedTargetId}
                      javaRuntimes={javaRuntimes}
                      autoJavaUpdate={settings.autoJavaUpdate}
                      onToggleAutoJava={() =>
                        setSettings((prev) => ({
                          ...prev,
                          autoJavaUpdate: !prev.autoJavaUpdate,
                        }))
                      }
                      onCheckJavaUpdates={handleCheckJavaUpdates}
                      checkingJava={checkingJava}
                      onUpdateJavaRuntime={(id) => void updateJavaRuntime(id)}
                      onUpdateAllJava={handleUpdateAllJava}
                      onOpenChangelog={() => setChangelogOpen(true)}
                      onInstallTargetProfile={handleInstallTargetProfile}
                      language={settings.language}
                      onChangeLanguage={(lang) =>
                        setSettings((prev) => ({ ...prev, language: lang }))
                      }
                      onAddLog={addLog}
                    />
                  )}

                  {activeTab === 'mods' && (
                    <ModsView
                      key="tab-mods"
                      mods={MOD_CATALOG}
                      profiles={profiles}
                      activeProfile={activeProfile}
                      onSelectProfile={setActiveProfileId}
                      onToggleMod={handleToggleMod}
                      onApplyPreset={handleApplyModPreset}
                    />
                  )}

                  {activeTab === 'accounts' && (
                    <AccountsView
                      key="tab-accounts"
                      accounts={accounts}
                      activeAccountId={activeAccount.id}
                      onSelectAccount={(id) => {
                        setActiveAccountId(id);
                        const acc = accounts.find((a) => a.id === id);
                        if (acc) showToast(`Switched to ${acc.username}`);
                      }}
                      onAddAccount={handleAddAccount}
                      onRemoveAccount={handleRemoveAccount}
                    />
                  )}

                  {activeTab === 'settings' && (
                    <SettingsView
                      key="tab-settings"
                      settings={settings}
                      wallpapers={allWallpapers}
                      onUpdateSettings={(patch) =>
                        setSettings((prev) => ({ ...prev, ...patch }))
                      }
                      onUploadWallpaper={handleUploadWallpaper}
                      onDeleteCustomWallpaper={handleDeleteCustomWallpaper}
                      onOpenInstallTab={() => setActiveTab('install')}
                      onResetAll={handleResetAll}
                    />
                  )}
                </AnimatePresence>
              </div>

              {/* Console Drawer & Changelog Modal */}
              <ConsoleDrawer
                open={consoleOpen}
                onClose={() => setConsoleOpen(false)}
                logs={logs}
                onClearLogs={() => setLogs([])}
                onCommand={handleConsoleCommand}
              />

              <ChangelogModal
                open={changelogOpen}
                onClose={() => setChangelogOpen(false)}
                targets={MINECRAFT_TARGETS}
              />

              {/* Windows Close Confirmation Modal */}
              <AnimatePresence>
                {exitModalOpen && (
                  <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      onClick={() => setExitModalOpen(false)}
                      className="absolute inset-0 bg-black/70 backdrop-blur-sm"
                    />
                    <motion.div
                      initial={{ opacity: 0, scale: 0.95, y: 10 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95, y: 8 }}
                      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                      className="relative w-full max-w-sm rounded-2xl bg-[#111114] border border-white/12 shadow-2xl p-6 space-y-5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <StreetLogoMark size={28} />
                          <div>
                            <h3 className="text-sm font-bold text-white">
                              Close Street Client?
                            </h3>
                            <p className="text-xs text-zinc-400 mt-0.5">
                              {launchState.phase === 'running'
                                ? `${activeProfile.name} is currently running.`
                                : 'Minimize to taskbar or open Setup.exe.'}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setExitModalOpen(false)}
                          className="w-7 h-7 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 flex items-center justify-center"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="flex flex-col gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setExitModalOpen(false);
                            setMinimized(true);
                          }}
                          className="w-full h-10 rounded-xl bg-white hover:bg-zinc-200 text-zinc-950 text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                        >
                          <Minimize2 className="w-3.5 h-3.5" />
                          <span>Minimize to Windows Taskbar</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setExitModalOpen(false);
                            setActiveTab('install');
                          }}
                          className="w-full h-10 rounded-xl bg-white/[0.07] hover:bg-white/[0.13] text-white text-xs font-medium flex items-center justify-center gap-2 transition-colors"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Open Setup.exe Installer</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setExitModalOpen(false)}
                          className="w-full h-9 rounded-xl text-zinc-400 hover:text-white text-xs font-medium transition-colors"
                        >
                          Cancel
                        </button>
                      </div>
                    </motion.div>
                  </div>
                )}
              </AnimatePresence>

              {/* Floating Subtle Toast */}
              <AnimatePresence>
                {toast && (
                  <motion.div
                    initial={{ opacity: 0, y: 14, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.96 }}
                    transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                    className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-[#141418]/95 backdrop-blur-xl border border-white/15 shadow-[0_12px_36px_rgba(0,0,0,0.65)] text-xs font-medium text-zinc-100 flex items-center gap-2 whitespace-nowrap"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>{toast}</span>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.main>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
