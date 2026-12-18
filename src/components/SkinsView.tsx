import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  Download,
  Palette,
  Plus,
  RotateCcw,
  Shield,
  Shirt,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import { CAPE_CATALOG } from '../data/defaults';
import { Account, CapeId, SkinItem, SkinModel } from '../types/launcher';
import {
  renderProceduralHeadAvatar,
  renderSkinToMinecraft64Png,
  sliceMinecraftSkinPng,
} from '../utils/skinCanvas';
import { PixelAvatar, STREET_CLIENT_LOGO_URL } from './BrandMark';
import { SkinPose, SkinViewer3D } from './SkinViewer3D';

interface SkinsViewProps {
  skins: SkinItem[];
  activeAccount: Account;
  onApplySkinToAccount: (skin: SkinItem) => void;
  onAddSkin: (skin: SkinItem) => void;
  onUpdateSkin: (skin: SkinItem) => void;
  onDeleteSkin: (id: string) => void;
}

const SKIN_TONES = ['#f2cbb0', '#e8be9e', '#d9a57e', '#c68d65', '#8d5524', '#9ca3af'];
const COLOR_SWATCHES = [
  '#38bdf8',
  '#f97316',
  '#ef4444',
  '#22c55e',
  '#facc15',
  '#f472b6',
  '#a855f7',
  '#18181b',
  '#1e293b',
  '#3f3f46',
  '#f4f4f5',
];

export const SkinsView: React.FC<SkinsViewProps> = ({
  skins,
  activeAccount,
  onApplySkinToAccount,
  onAddSkin,
  onUpdateSkin,
  onDeleteSkin,
}) => {
  const initialSelected =
    skins.find((s) => s.id === activeAccount.activeSkinId) ?? skins[0];

  const [selectedSkinId, setSelectedSkinId] = useState<string>(initialSelected.id);
  const [studioTab, setStudioTab] = useState<'wardrobe' | 'customize' | 'capes'>('wardrobe');
  const [pose, setPose] = useState<SkinPose>('idle');
  const [yaw, setYaw] = useState(-24);
  const [pitch, setPitch] = useState(-6);
  const [uploadError, setUploadError] = useState('');
  const [dragOver, setDragOver] = useState(false);

  const selectedSkin = skins.find((s) => s.id === selectedSkinId) ?? skins[0];

  // Local draft for live Customize editing
  const [draft, setDraft] = useState<SkinItem>(selectedSkin);

  useEffect(() => {
    setDraft(selectedSkin);
  }, [selectedSkin.id]);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const previewSkin = studioTab === 'customize' ? draft : selectedSkin;
  const isEquipped = activeAccount.activeSkinId === previewSkin.id;

  const handlePngUpload = async (file: File) => {
    if (!file.type.includes('png') && !file.name.toLowerCase().endsWith('.png')) {
      setUploadError('Please upload a valid Minecraft .png skin texture (64×64 or 64×32).');
      return;
    }
    setUploadError('');
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result !== 'string') return;
      try {
        const sliced = await sliceMinecraftSkinPng(reader.result);
        const cleanName =
          file.name.replace(/\.png$/i, '').replace(/[_-]+/g, ' ').slice(0, 24) ||
          'Custom Skin';
        const newSkin: SkinItem = {
          id: `skin-png-${Date.now()}`,
          name: cleanName,
          model: previewSkin.model,
          capeId: previewSkin.capeId,
          skinTone: '#d9a57e',
          hairColor: '#18181b',
          primaryColor: '#1e293b',
          accentColor: '#38bdf8',
          pantsColor: '#111827',
          eyeColor: '#38bdf8',
          customTextureUrl: reader.result,
          customHeadUrl: sliced.avatarHead,
          isCustom: true,
          createdAt: 'Uploaded PNG',
        };
        onAddSkin(newSkin);
        setSelectedSkinId(newSkin.id);
        onApplySkinToAccount(newSkin);
        setStudioTab('wardrobe');
      } catch {
        setUploadError('Could not read PNG texture. Try another Minecraft 64×64 skin file.');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDownloadPng = () => {
    const dataUrl = renderSkinToMinecraft64Png(previewSkin);
    if (!dataUrl) return;
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `${previewSkin.name.toLowerCase().replace(/\s+/g, '-')}-64x64.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleSetModel = (model: SkinModel) => {
    if (studioTab === 'customize') {
      setDraft((d) => ({ ...d, model }));
    } else {
      const updated = { ...selectedSkin, model };
      onUpdateSkin(updated);
      if (activeAccount.activeSkinId === updated.id) {
        onApplySkinToAccount(updated);
      }
    }
  };

  const handleSelectCape = (capeId: CapeId) => {
    const updated = { ...selectedSkin, capeId };
    onUpdateSkin(updated);
    setDraft((d) => ({ ...d, capeId }));
    if (activeAccount.activeSkinId === updated.id) {
      onApplySkinToAccount(updated);
    }
    // Rotate toward back so user immediately sees their cape in 3D!
    if (capeId !== 'none') {
      setYaw(155);
      setPitch(-8);
    } else {
      setYaw(-24);
      setPitch(-6);
    }
  };

  const handleSaveCustomAsNew = () => {
    const created: SkinItem = {
      ...draft,
      id: `skin-custom-${Date.now()}`,
      name: draft.name.trim() || 'Custom Street Skin',
      customTextureUrl: undefined,
      customHeadUrl: renderProceduralHeadAvatar(draft),
      isCustom: true,
      createdAt: 'Custom Studio',
    };
    onAddSkin(created);
    setSelectedSkinId(created.id);
    onApplySkinToAccount(created);
    setStudioTab('wardrobe');
  };

  const handleApplyActive = () => {
    if (studioTab === 'customize') {
      const updated: SkinItem = {
        ...draft,
        customHeadUrl: draft.customTextureUrl
          ? draft.customHeadUrl
          : renderProceduralHeadAvatar(draft),
      };
      onUpdateSkin(updated);
      onApplySkinToAccount(updated);
    } else {
      const enriched: SkinItem = {
        ...selectedSkin,
        customHeadUrl:
          selectedSkin.customHeadUrl ?? renderProceduralHeadAvatar(selectedSkin),
      };
      onApplySkinToAccount(enriched);
    }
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
              Skin System &amp; 3D Wardrobe
            </h1>
            <p className="text-sm text-zinc-400 mt-1">
              Upload any 64×64 Minecraft PNG skin, customize colors live, equip Street Client capes, and sync directly to{' '}
              <span className="text-zinc-200 font-medium">{activeAccount.username}</span>.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleDownloadPng}
              className="h-10 px-3.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs font-medium text-zinc-200 flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export 64×64 PNG</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="h-10 px-4 rounded-xl bg-white hover:bg-zinc-200 text-zinc-950 text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload .PNG Skin</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handlePngUpload(file);
                e.target.value = '';
              }}
            />
          </div>
        </div>

        {/* Main 2-Column Skin Studio */}
        <div className="mt-7 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* LEFT: 3D Interactive Minecraft Character Stage */}
          <div className="lg:col-span-5 rounded-2xl bg-gradient-to-b from-white/[0.04] to-black/40 border border-white/10 overflow-hidden flex flex-col">
            {/* Stage Top Bar */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/8">
              <div className="min-w-0">
                <div className="text-sm font-bold text-white truncate">
                  {previewSkin.name}
                </div>
                <div className="text-[11px] text-zinc-400">
                  {previewSkin.model === 'slim' ? 'Slim (Alex 3px)' : 'Classic (Steve 4px)'} · Drag to spin 360°
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setYaw((y) => (Math.abs(y) > 90 ? -24 : 156));
                    setPitch(-6);
                  }}
                  className="h-7 px-2.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-[11px] font-medium text-zinc-300 transition-colors"
                >
                  Flip
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setYaw(-24);
                    setPitch(-6);
                  }}
                  title="Reset camera angle"
                  className="w-7 h-7 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-zinc-300 flex items-center justify-center transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* 3D Canvas Stage */}
            <SkinViewer3D
              skin={previewSkin}
              pose={pose}
              yaw={yaw}
              pitch={pitch}
              onRotate={(y, p) => {
                setYaw(y);
                setPitch(p);
              }}
            />

            {/* Pose & Arm Model Controls */}
            <div className="px-4 py-3.5 border-t border-white/8 bg-black/25 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1 p-1 rounded-lg bg-white/[0.04] border border-white/8">
                  {(['idle', 'walk', 'wave', 'static'] as SkinPose[]).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPose(p)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium capitalize transition-colors ${
                        pose === p
                          ? 'bg-white/14 text-white'
                          : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1 p-1 rounded-lg bg-white/[0.04] border border-white/8">
                  {(['classic', 'slim'] as SkinModel[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => handleSetModel(m)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium capitalize transition-colors ${
                        previewSkin.model === m
                          ? 'bg-white/14 text-white'
                          : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={handleApplyActive}
                className={`w-full h-11 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-all active:scale-[0.99] ${
                  isEquipped && studioTab !== 'customize'
                    ? 'bg-emerald-500/20 border border-emerald-500/35 text-emerald-300 hover:bg-emerald-500/25'
                    : 'bg-white hover:bg-zinc-200 text-zinc-950'
                }`}
              >
                <Check className="w-4 h-4" />
                <span>
                  {isEquipped && studioTab !== 'customize'
                    ? `Equipped on ${activeAccount.username}`
                    : `Apply Skin to ${activeAccount.username}`}
                </span>
              </button>
            </div>
          </div>

          {/* RIGHT: Wardrobe / Customize / Capes Studio */}
          <div className="lg:col-span-7 space-y-5">
            {/* Studio Sub-navigation */}
            <div className="flex items-center gap-1 p-1 rounded-xl bg-white/[0.04] border border-white/8 w-fit">
              <button
                type="button"
                onClick={() => setStudioTab('wardrobe')}
                className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors ${
                  studioTab === 'wardrobe'
                    ? 'bg-white text-zinc-950'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Shirt className="w-3.5 h-3.5" />
                <span>Wardrobe ({skins.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setStudioTab('customize')}
                className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors ${
                  studioTab === 'customize'
                    ? 'bg-white text-zinc-950'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Palette className="w-3.5 h-3.5" />
                <span>Customize</span>
              </button>
              <button
                type="button"
                onClick={() => setStudioTab('capes')}
                className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors ${
                  studioTab === 'capes'
                    ? 'bg-white text-zinc-950'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Shield className="w-3.5 h-3.5" />
                <span>Capes</span>
              </button>
            </div>

            <AnimatePresence mode="wait">
              {studioTab === 'wardrobe' && (
                <motion.div
                  key="skin-wardrobe"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.16 }}
                  className="space-y-5"
                >
                  {/* Drag & Drop PNG Upload Zone */}
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragOver(true);
                    }}
                    onDragLeave={() => setDragOver(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragOver(false);
                      const file = e.dataTransfer.files?.[0];
                      if (file) void handlePngUpload(file);
                    }}
                    onClick={() => fileInputRef.current?.click()}
                    className={`p-5 rounded-2xl border border-dashed cursor-pointer transition-colors flex flex-col sm:flex-row items-center justify-between gap-4 ${
                      dragOver
                        ? 'border-sky-400 bg-sky-500/10'
                        : 'border-white/15 bg-white/[0.025] hover:border-white/30 hover:bg-white/[0.04]'
                    }`}
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="w-10 h-10 rounded-xl bg-white/[0.07] flex items-center justify-center text-zinc-200 shrink-0">
                        <Upload className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-white">
                          Drop a Minecraft skin .PNG file here
                        </div>
                        <div className="text-xs text-zinc-400 mt-0.5">
                          Supports standard 64×64 (with hat/jacket overlays) and legacy 64×32 skins. Works on Microsoft &amp; Cracked accounts.
                        </div>
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-white px-3 py-1.5 rounded-lg bg-white/10 shrink-0">
                      Browse file
                    </span>
                  </div>

                  {uploadError && (
                    <p className="text-xs text-red-400">{uploadError}</p>
                  )}

                  {/* Wardrobe Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
                    {skins.map((skin) => {
                      const active = skin.id === selectedSkin.id;
                      const equipped = skin.id === activeAccount.activeSkinId;
                      return (
                        <div
                          key={skin.id}
                          onClick={() => setSelectedSkinId(skin.id)}
                          className={`group relative p-3.5 rounded-2xl border cursor-pointer transition-all ${
                            active
                              ? 'bg-white/[0.08] border-white/35'
                              : 'bg-white/[0.025] border-white/8 hover:border-white/20'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <PixelAvatar
                              username={skin.name}
                              primary={skin.accentColor}
                              accent={skin.hairColor}
                              eyeColor={skin.eyeColor}
                              customHeadUrl={skin.customHeadUrl}
                              size={40}
                            />
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-bold text-white truncate">
                                {skin.name}
                              </div>
                              <div className="text-[11px] text-zinc-400 mt-0.5 capitalize">
                                {skin.model} · {skin.createdAt}
                              </div>
                            </div>
                          </div>

                          {/* Color bar & equipped status */}
                          <div className="mt-3 pt-2.5 border-t border-white/8 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1">
                              <span
                                className="w-3 h-3 rounded-sm border border-white/15"
                                style={{ backgroundColor: skin.primaryColor }}
                              />
                              <span
                                className="w-3 h-3 rounded-sm border border-white/15"
                                style={{ backgroundColor: skin.accentColor }}
                              />
                              <span
                                className="w-3 h-3 rounded-sm border border-white/15"
                                style={{ backgroundColor: skin.pantsColor }}
                              />
                            </div>

                            {equipped ? (
                              <span className="text-[11px] font-medium text-emerald-400 flex items-center gap-1">
                                <Check className="w-3 h-3" />
                                <span>Active</span>
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedSkinId(skin.id);
                                  onApplySkinToAccount({
                                    ...skin,
                                    customHeadUrl:
                                      skin.customHeadUrl ?? renderProceduralHeadAvatar(skin),
                                  });
                                }}
                                className="text-[11px] font-medium text-zinc-300 hover:text-white transition-colors"
                              >
                                Equip
                              </button>
                            )}
                          </div>

                          {skin.isCustom && skins.length > 1 && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onDeleteSkin(skin.id);
                                if (selectedSkinId === skin.id) {
                                  const next = skins.find((s) => s.id !== skin.id);
                                  if (next) setSelectedSkinId(next.id);
                                }
                              }}
                              title="Delete custom skin"
                              className="absolute top-2 right-2 w-6 h-6 rounded-lg bg-black/60 opacity-0 group-hover:opacity-100 hover:bg-red-600 text-zinc-300 hover:text-white flex items-center justify-center transition-all"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </motion.div>
              )}

              {studioTab === 'customize' && (
                <motion.div
                  key="skin-customize"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.16 }}
                  className="p-6 rounded-2xl bg-white/[0.03] border border-white/10 space-y-5"
                >
                  {draft.customTextureUrl && (
                    <div className="px-3.5 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-between gap-3 text-xs text-amber-200">
                      <span>This skin uses an uploaded PNG texture. Switch to custom builder colors?</span>
                      <button
                        type="button"
                        onClick={() =>
                          setDraft((d) => ({
                            ...d,
                            customTextureUrl: undefined,
                            customHeadUrl: undefined,
                          }))
                        }
                        className="px-2.5 py-1 rounded-lg bg-amber-400 text-zinc-950 font-semibold shrink-0"
                      >
                        Switch
                      </button>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs text-zinc-400 mb-1.5">Skin Name</label>
                    <input
                      type="text"
                      maxLength={24}
                      value={draft.name}
                      onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                      className="w-full h-10 px-3.5 rounded-xl bg-[#16161b] border border-white/12 text-sm text-white focus:outline-none focus:border-white/30"
                    />
                  </div>

                  {/* Skin Tone */}
                  <div>
                    <div className="text-xs text-zinc-400 mb-2">Skin Tone</div>
                    <div className="flex flex-wrap items-center gap-2">
                      {SKIN_TONES.map((tone) => (
                        <button
                          key={tone}
                          type="button"
                          onClick={() =>
                            setDraft({ ...draft, skinTone: tone, customTextureUrl: undefined })
                          }
                          style={{ backgroundColor: tone }}
                          className={`w-7 h-7 rounded-lg border transition-transform ${
                            draft.skinTone === tone
                              ? 'border-white scale-110 ring-2 ring-white/30'
                              : 'border-white/15 hover:scale-105'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Color pickers */}
                  {(
                    [
                      { label: 'Hoodie / Jacket', key: 'primaryColor' },
                      { label: 'Accent / Visor Stripe', key: 'accentColor' },
                      { label: 'Hair / Helmet', key: 'hairColor' },
                      { label: 'Pants / Jeans', key: 'pantsColor' },
                      { label: 'Eye Color', key: 'eyeColor' },
                    ] as const
                  ).map((row) => (
                    <div key={row.key}>
                      <div className="flex items-center justify-between text-xs mb-2">
                        <span className="text-zinc-400">{row.label}</span>
                        <span className="font-mono text-[11px] text-zinc-500">
                          {draft[row.key]}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {COLOR_SWATCHES.map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            onClick={() =>
                              setDraft({
                                ...draft,
                                [row.key]: hex,
                                customTextureUrl: undefined,
                              })
                            }
                            style={{ backgroundColor: hex }}
                            className={`w-6 h-6 rounded-md border transition-transform ${
                              draft[row.key] === hex
                                ? 'border-white scale-110 ring-2 ring-white/30'
                                : 'border-white/15 hover:scale-105'
                            }`}
                          />
                        ))}
                        <input
                          type="color"
                          aria-label={`Custom ${row.label} color`}
                          value={draft[row.key]}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              [row.key]: e.target.value,
                              customTextureUrl: undefined,
                            })
                          }
                          className="w-7 h-6 rounded bg-transparent border border-white/15 cursor-pointer"
                        />
                      </div>
                    </div>
                  ))}

                  <div className="pt-2 flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={handleSaveCustomAsNew}
                      className="h-10 px-4 rounded-xl bg-white hover:bg-zinc-200 text-zinc-950 text-xs font-semibold flex items-center gap-2 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Save as New Skin &amp; Equip</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleApplyActive}
                      className="h-10 px-4 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-white text-xs font-medium flex items-center gap-2 transition-colors"
                    >
                      <User className="w-3.5 h-3.5" />
                      <span>Update Current Skin</span>
                    </button>
                  </div>
                </motion.div>
              )}

              {studioTab === 'capes' && (
                <motion.div
                  key="skin-capes"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.16 }}
                  className="grid grid-cols-1 sm:grid-cols-2 gap-3.5"
                >
                  {CAPE_CATALOG.map((cape) => {
                    const active = previewSkin.capeId === cape.id;
                    return (
                      <button
                        key={cape.id}
                        type="button"
                        onClick={() => handleSelectCape(cape.id)}
                        className={`p-4 rounded-2xl border text-left flex items-center gap-4 transition-all ${
                          active
                            ? 'bg-white/[0.08] border-white/35'
                            : 'bg-white/[0.025] border-white/8 hover:border-white/20'
                        }`}
                      >
                        <div
                          className="w-12 h-16 rounded-lg border border-white/15 shrink-0 flex items-center justify-center overflow-hidden"
                          style={{
                            background: `linear-gradient(180deg, ${cape.bgFrom}, ${cape.bgTo})`,
                          }}
                        >
                          {cape.id === 'none' ? (
                            <span className="text-[10px] font-mono text-zinc-500">OFF</span>
                          ) : cape.usesLogo ? (
                            <img
                              src={STREET_CLIENT_LOGO_URL}
                              alt=""
                              referrerPolicy="no-referrer"
                              className="w-8 h-8 object-contain"
                            />
                          ) : (
                            <div
                              className="w-4 h-4 rotate-45 border-2"
                              style={{ borderColor: cape.accent }}
                            />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-bold text-white truncate">
                              {cape.name}
                            </span>
                            {active && <Check className="w-4 h-4 text-emerald-400 shrink-0" />}
                          </div>
                          <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                            {cape.description}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
