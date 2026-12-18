export type LauncherTab =
  | 'home'
  | 'profiles'
  | 'skins'
  | 'install'
  | 'mods'
  | 'accounts'
  | 'settings';

export type LoaderType = 'StreetClient' | 'Fabric' | 'Vanilla';

export type GcProfile = 'Generational ZGC' | 'Low-pause G1GC';

export type AccountType = 'microsoft' | 'cracked';

export type SkinModel = 'classic' | 'slim';

export type CapeId = 'none' | 'street-sc' | 'founder' | 'pale-garden' | 'migrator';

export interface SkinItem {
  id: string;
  name: string;
  model: SkinModel;
  capeId: CapeId;
  skinTone: string;
  hairColor: string;
  primaryColor: string;
  accentColor: string;
  pantsColor: string;
  eyeColor: string;
  customTextureUrl?: string;
  customHeadUrl?: string;
  isCustom?: boolean;
  createdAt: string;
}

export interface CapeItem {
  id: CapeId;
  name: string;
  description: string;
  bgFrom: string;
  bgTo: string;
  accent: string;
  usesLogo?: boolean;
}

export interface MinecraftTarget {
  id: string;
  version: string;
  label: string;
  isLatest?: boolean;
  javaId: string;
  javaLabel: string;
  gcProfile: GcProfile;
  delivery: 'On-demand JAR' | 'Bundled & synced';
  loaderJar: string;
  managedRuntimeLabel: string;
  instancePath: string;
  sizeMb: number;
  releaseDate: string;
  sha256: string;
  changelog: string[];
}

export type JavaRuntimeStatus =
  | 'up-to-date'
  | 'update-available'
  | 'downloading'
  | 'verifying'
  | 'not-installed';

export interface JavaRuntime {
  id: string;
  major: number;
  name: string;
  vendor: string;
  installedVersion: string | null;
  latestVersion: string;
  sizeMb: number;
  status: JavaRuntimeStatus;
  progress: number;
  gcDefault: GcProfile;
  installPath: string;
  sha256: string;
  lastChecked: string;
}

export interface GameProfile {
  id: string;
  name: string;
  version: string;
  loader: LoaderType;
  ramGb: number;
  javaId: string;
  gcProfile: GcProfile;
  resolution: string;
  jvmArgs: string;
  lastPlayed: string;
  playtimeHours: number;
  modIds: string[];
  serverAddress?: string;
}

export interface Account {
  id: string;
  username: string;
  type: AccountType;
  uuid: string;
  email?: string;
  skinPrimary: string;
  skinAccent: string;
  eyeColor: string;
  activeSkinId?: string;
  customHeadUrl?: string;
  cape?: string;
  addedAt: string;
  verified: boolean;
}

export interface ModItem {
  id: string;
  name: string;
  author: string;
  category: 'Performance' | 'PvP & HUD' | 'Visuals' | 'Utility';
  version: string;
  downloads: string;
  description: string;
  builtIn: boolean;
  mcVersions: string[];
}

export interface WallpaperItem {
  id: string;
  name: string;
  subtitle: string;
  url: string;
  isCustom?: boolean;
}

export interface ConsoleLog {
  id: string;
  timestamp: string;
  level: 'INFO' | 'JAVA' | 'SYNC' | 'WARN' | 'ERROR' | 'GAME';
  message: string;
}

export interface LauncherSettings {
  wallpaperId: string;
  customWallpapers: WallpaperItem[];
  wallpaperDim: number;
  wallpaperBlur: number;
  wallpaperParallax: boolean;
  autoJavaUpdate: boolean;
  autoCheckInterval: 'Every launch' | 'Daily' | 'Weekly';
  closeOnLaunch: boolean;
  hardwareAcceleration: boolean;
  language: string;
  windowedFrame: boolean;
  featuredServer: string;
  defaultRamGb: number;
  defaultGc: GcProfile;
}

export type LaunchPhase =
  | 'idle'
  | 'checking-java'
  | 'updating-java'
  | 'fetching-jar'
  | 'syncing-mods'
  | 'launching'
  | 'running';

export interface LaunchState {
  phase: LaunchPhase;
  progress: number;
  detail: string;
  startedAt: number | null;
  profileId: string | null;
}
