import React, { useEffect, useRef, useState } from 'react';
import { CAPE_CATALOG } from '../data/defaults';
import { SkinItem } from '../types/launcher';
import { SlicedSkinTextures, sliceMinecraftSkinPng } from '../utils/skinCanvas';
import { STREET_CLIENT_LOGO_URL } from './BrandMark';

export type SkinPose = 'idle' | 'walk' | 'wave' | 'static';

interface SkinViewer3DProps {
  skin: SkinItem;
  pose: SkinPose;
  yaw: number;
  pitch: number;
  onRotate: (yaw: number, pitch: number) => void;
}

interface CubeFaceStyle {
  front?: React.ReactNode;
  back?: React.ReactNode;
  left?: React.ReactNode;
  right?: React.ReactNode;
  top?: React.ReactNode;
  bottom?: React.ReactNode;
}

interface VoxelBoxProps {
  w: number;
  h: number;
  d: number;
  faces: CubeFaceStyle;
  baseColor: string;
  className?: string;
  style?: React.CSSProperties;
}

const VoxelBox: React.FC<VoxelBoxProps> = ({
  w,
  h,
  d,
  faces,
  baseColor,
  className = '',
  style,
}) => {
  const faceCommon: React.CSSProperties = {
    position: 'absolute',
    backfaceVisibility: 'hidden',
    backgroundColor: baseColor,
    imageRendering: 'pixelated',
  };

  return (
    <div
      className={className}
      style={{
        width: w,
        height: h,
        position: 'relative',
        transformStyle: 'preserve-3d',
        ...style,
      }}
    >
      {/* Front */}
      <div
        style={{
          ...faceCommon,
          width: w,
          height: h,
          transform: `translateZ(${d / 2}px)`,
        }}
      >
        {faces.front}
      </div>
      {/* Back */}
      <div
        style={{
          ...faceCommon,
          width: w,
          height: h,
          transform: `rotateY(180deg) translateZ(${d / 2}px)`,
          filter: 'brightness(0.86)',
        }}
      >
        {faces.back}
      </div>
      {/* Right */}
      <div
        style={{
          ...faceCommon,
          width: d,
          height: h,
          left: (w - d) / 2,
          transform: `rotateY(90deg) translateZ(${w / 2}px)`,
          filter: 'brightness(0.9)',
        }}
      >
        {faces.right}
      </div>
      {/* Left */}
      <div
        style={{
          ...faceCommon,
          width: d,
          height: h,
          left: (w - d) / 2,
          transform: `rotateY(-90deg) translateZ(${w / 2}px)`,
          filter: 'brightness(0.82)',
        }}
      >
        {faces.left}
      </div>
      {/* Top */}
      <div
        style={{
          ...faceCommon,
          width: w,
          height: d,
          top: (h - d) / 2,
          transform: `rotateX(90deg) translateZ(${h / 2}px)`,
          filter: 'brightness(1.06)',
        }}
      >
        {faces.top}
      </div>
      {/* Bottom */}
      <div
        style={{
          ...faceCommon,
          width: w,
          height: d,
          top: (h - d) / 2,
          transform: `rotateX(-90deg) translateZ(${h / 2}px)`,
          filter: 'brightness(0.72)',
        }}
      >
        {faces.bottom}
      </div>
    </div>
  );
};

export const SkinViewer3D: React.FC<SkinViewer3DProps> = ({
  skin,
  pose,
  yaw,
  pitch,
  onRotate,
}) => {
  const [sliced, setSliced] = useState<SlicedSkinTextures | null>(null);
  const [phase, setPhase] = useState(0);
  const dragRef = useRef<{ active: boolean; x: number; y: number; yaw: number; pitch: number }>({
    active: false,
    x: 0,
    y: 0,
    yaw,
    pitch,
  });

  useEffect(() => {
    if (!skin.customTextureUrl) {
      setSliced(null);
      return;
    }
    let cancelled = false;
    sliceMinecraftSkinPng(skin.customTextureUrl)
      .then((res) => {
        if (!cancelled) setSliced(res);
      })
      .catch(() => {
        if (!cancelled) setSliced(null);
      });
    return () => {
      cancelled = true;
    };
  }, [skin.customTextureUrl]);

  // Smooth animation loop for walk / idle / wave poses
  useEffect(() => {
    if (pose === 'static') {
      setPhase(0);
      return;
    }
    let rafId = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const elapsed = (now - start) / 1000;
      setPhase(elapsed);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [pose]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { active: true, x: e.clientX, y: e.clientY, yaw, pitch };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.x;
    const dy = e.clientY - dragRef.current.y;
    const nextYaw = dragRef.current.yaw + dx * 0.75;
    const nextPitch = Math.max(-38, Math.min(38, dragRef.current.pitch - dy * 0.45));
    onRotate(nextYaw, nextPitch);
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  // Pose joint angles
  const swing = pose === 'walk' ? Math.sin(phase * 5.2) * 32 : 0;
  const idleSway = pose === 'idle' ? Math.sin(phase * 2.1) * 4 : 0;
  const headNod = pose === 'idle' ? Math.sin(phase * 1.4) * 3 : 0;
  const headTurn = pose === 'idle' ? Math.sin(phase * 0.9) * 7 : 0;
  const rightArmX =
    pose === 'walk' ? -swing : pose === 'wave' ? -135 : idleSway;
  const rightArmZ =
    pose === 'wave' ? 18 + Math.sin(phase * 8) * 18 : 3 + Math.abs(idleSway) * 0.5;
  const leftArmX = pose === 'walk' ? swing : -idleSway;
  const leftArmZ = -3 - Math.abs(idleSway) * 0.5;
  const capeLift =
    pose === 'walk' ? 24 + Math.abs(Math.sin(phase * 5.2)) * 12 : 12 + Math.sin(phase * 2) * 3;

  // Dimensions (1 Minecraft pixel = 7.5px)
  const P = 7.5;
  const headS = 8 * P; // 60
  const bodyW = 8 * P; // 60
  const bodyH = 12 * P; // 90
  const bodyD = 4 * P; // 30
  const armW = (skin.model === 'slim' ? 3 : 4) * P;
  const armH = 12 * P;
  const legW = 4 * P;
  const legH = 12 * P;

  const cape = CAPE_CATALOG.find((c) => c.id === skin.capeId);

  const imgFace = (src?: string) =>
    src ? (
      <img
        src={src}
        alt=""
        draggable={false}
        className="w-full h-full object-cover select-none pointer-events-none"
        style={{ imageRendering: 'pixelated' }}
      />
    ) : null;

  return (
    <div
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className="relative w-full h-[360px] sm:h-[400px] flex items-center justify-center cursor-grab active:cursor-grabbing select-none touch-none"
      style={{ perspective: 950 }}
    >
      {/* Ground spotlight shadow */}
      <div
        className="absolute bottom-8 w-44 h-9 rounded-full blur-xl opacity-60 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle, rgba(56,189,248,0.28) 0%, rgba(0,0,0,0.85) 70%)',
        }}
      />

      {/* 3D Character Root */}
      <div
        style={{
          transformStyle: 'preserve-3d',
          transform: `rotateX(${pitch}deg) rotateY(${yaw}deg) translateY(-10px)`,
          transition: dragRef.current.active ? 'none' : 'transform 0.08s linear',
        }}
        className="relative flex flex-col items-center"
      >
        {/* HEAD */}
        <div
          style={{
            transformStyle: 'preserve-3d',
            transformOrigin: 'center bottom',
            transform: `rotateX(${headNod}deg) rotateY(${headTurn}deg)`,
          }}
        >
          <VoxelBox
            w={headS}
            h={headS}
            d={headS}
            baseColor={skin.skinTone}
            faces={
              sliced
                ? {
                    front: imgFace(sliced.headFront),
                    back: imgFace(sliced.headBack),
                    left: imgFace(sliced.headLeft),
                    right: imgFace(sliced.headRight),
                    top: imgFace(sliced.headTop),
                    bottom: imgFace(sliced.headBottom),
                  }
                : {
                    front: (
                      <div className="relative w-full h-full">
                        {/* Hair & visor stripe */}
                        <div
                          className="absolute inset-x-0 top-0 h-[25%]"
                          style={{ backgroundColor: skin.hairColor }}
                        />
                        <div
                          className="absolute inset-x-0 top-[12.5%] h-[12.5%]"
                          style={{ backgroundColor: skin.accentColor }}
                        />
                        <div
                          className="absolute left-0 top-[25%] w-[12.5%] h-[25%]"
                          style={{ backgroundColor: skin.hairColor }}
                        />
                        <div
                          className="absolute right-0 top-[25%] w-[12.5%] h-[25%]"
                          style={{ backgroundColor: skin.hairColor }}
                        />
                        {/* Eyes */}
                        <div className="absolute top-[50%] left-[12.5%] w-[25%] h-[12.5%] flex">
                          <div className="w-1/2 h-full bg-white" />
                          <div
                            className="w-1/2 h-full"
                            style={{ backgroundColor: skin.eyeColor }}
                          />
                        </div>
                        <div className="absolute top-[50%] right-[12.5%] w-[25%] h-[12.5%] flex">
                          <div
                            className="w-1/2 h-full"
                            style={{ backgroundColor: skin.eyeColor }}
                          />
                          <div className="w-1/2 h-full bg-white" />
                        </div>
                        {/* Mouth */}
                        <div className="absolute top-[75%] left-[37.5%] w-[25%] h-[12.5%] bg-[#9c6244]/85" />
                      </div>
                    ),
                    back: (
                      <div
                        className="w-full h-full"
                        style={{
                          background: `linear-gradient(180deg, ${skin.hairColor} 0%, ${skin.hairColor} 78%, ${skin.skinTone} 78%)`,
                        }}
                      />
                    ),
                    left: (
                      <div
                        className="w-full h-full"
                        style={{
                          background: `linear-gradient(180deg, ${skin.hairColor} 0%, ${skin.hairColor} 38%, ${skin.skinTone} 38%)`,
                        }}
                      />
                    ),
                    right: (
                      <div
                        className="w-full h-full"
                        style={{
                          background: `linear-gradient(180deg, ${skin.hairColor} 0%, ${skin.hairColor} 38%, ${skin.skinTone} 38%)`,
                        }}
                      />
                    ),
                    top: (
                      <div
                        className="w-full h-full"
                        style={{ backgroundColor: skin.hairColor }}
                      />
                    ),
                  }
            }
          />
        </div>

        {/* TORSO + ARMS + CAPE */}
        <div
          className="relative flex items-start justify-center"
          style={{ transformStyle: 'preserve-3d' }}
        >
          {/* RIGHT ARM */}
          <div
            style={{
              position: 'absolute',
              right: bodyW,
              top: 0,
              transformStyle: 'preserve-3d',
              transformOrigin: 'center top',
              transform: `rotateX(${rightArmX}deg) rotateZ(${rightArmZ}deg)`,
            }}
          >
            <VoxelBox
              w={armW}
              h={armH}
              d={bodyD}
              baseColor={skin.primaryColor}
              faces={
                sliced
                  ? {
                      front: imgFace(sliced.armFront),
                      back: imgFace(sliced.armBack),
                      left: imgFace(sliced.armFront),
                      right: imgFace(sliced.armBack),
                    }
                  : {
                      front: (
                        <div className="w-full h-full flex flex-col justify-end">
                          <div
                            className="h-[14%] w-full"
                            style={{ backgroundColor: skin.accentColor }}
                          />
                          <div
                            className="h-[24%] w-full"
                            style={{ backgroundColor: skin.skinTone }}
                          />
                        </div>
                      ),
                      back: (
                        <div className="w-full h-full flex flex-col justify-end">
                          <div
                            className="h-[14%] w-full"
                            style={{ backgroundColor: skin.accentColor }}
                          />
                          <div
                            className="h-[24%] w-full"
                            style={{ backgroundColor: skin.skinTone }}
                          />
                        </div>
                      ),
                      left: (
                        <div className="w-full h-full flex flex-col justify-end">
                          <div
                            className="h-[14%] w-full"
                            style={{ backgroundColor: skin.accentColor }}
                          />
                          <div
                            className="h-[24%] w-full"
                            style={{ backgroundColor: skin.skinTone }}
                          />
                        </div>
                      ),
                      right: (
                        <div className="w-full h-full flex flex-col justify-end">
                          <div
                            className="h-[14%] w-full"
                            style={{ backgroundColor: skin.accentColor }}
                          />
                          <div
                            className="h-[24%] w-full"
                            style={{ backgroundColor: skin.skinTone }}
                          />
                        </div>
                      ),
                    }
              }
            />
          </div>

          {/* TORSO */}
          <VoxelBox
            w={bodyW}
            h={bodyH}
            d={bodyD}
            baseColor={skin.primaryColor}
            faces={
              sliced
                ? {
                    front: imgFace(sliced.bodyFront),
                    back: imgFace(sliced.bodyBack),
                  }
                : {
                    front: (
                      <div className="relative w-full h-full">
                        {/* Zipper / racing stripe */}
                        <div
                          className="absolute inset-y-0 left-[40%] w-[20%]"
                          style={{ backgroundColor: skin.accentColor }}
                        />
                        {/* Hoodie collar & belt */}
                        <div className="absolute top-0 left-[25%] w-[50%] h-[12%] bg-black/25" />
                        <div className="absolute bottom-0 inset-x-0 h-[14%] bg-zinc-900/90" />
                      </div>
                    ),
                    back: (
                      <div className="relative w-full h-full flex items-center justify-center">
                        <div
                          className="w-7 h-7 rounded-sm opacity-90"
                          style={{ backgroundColor: skin.accentColor }}
                        />
                      </div>
                    ),
                  }
            }
          />

          {/* LEFT ARM */}
          <div
            style={{
              position: 'absolute',
              left: bodyW,
              top: 0,
              transformStyle: 'preserve-3d',
              transformOrigin: 'center top',
              transform: `rotateX(${leftArmX}deg) rotateZ(${leftArmZ}deg)`,
            }}
          >
            <VoxelBox
              w={armW}
              h={armH}
              d={bodyD}
              baseColor={skin.primaryColor}
              faces={
                sliced
                  ? {
                      front: imgFace(sliced.armFront),
                      back: imgFace(sliced.armBack),
                      left: imgFace(sliced.armFront),
                      right: imgFace(sliced.armBack),
                    }
                  : {
                      front: (
                        <div className="w-full h-full flex flex-col justify-end">
                          <div
                            className="h-[14%] w-full"
                            style={{ backgroundColor: skin.accentColor }}
                          />
                          <div
                            className="h-[24%] w-full"
                            style={{ backgroundColor: skin.skinTone }}
                          />
                        </div>
                      ),
                      back: (
                        <div className="w-full h-full flex flex-col justify-end">
                          <div
                            className="h-[14%] w-full"
                            style={{ backgroundColor: skin.accentColor }}
                          />
                          <div
                            className="h-[24%] w-full"
                            style={{ backgroundColor: skin.skinTone }}
                          />
                        </div>
                      ),
                      left: (
                        <div className="w-full h-full flex flex-col justify-end">
                          <div
                            className="h-[14%] w-full"
                            style={{ backgroundColor: skin.accentColor }}
                          />
                          <div
                            className="h-[24%] w-full"
                            style={{ backgroundColor: skin.skinTone }}
                          />
                        </div>
                      ),
                      right: (
                        <div className="w-full h-full flex flex-col justify-end">
                          <div
                            className="h-[14%] w-full"
                            style={{ backgroundColor: skin.accentColor }}
                          />
                          <div
                            className="h-[24%] w-full"
                            style={{ backgroundColor: skin.skinTone }}
                          />
                        </div>
                      ),
                    }
              }
            />
          </div>

          {/* 3D CAPE ON BACK */}
          {cape && cape.id !== 'none' && (
            <div
              style={{
                position: 'absolute',
                top: 4,
                transformStyle: 'preserve-3d',
                transformOrigin: 'center top',
                transform: `translateZ(${-bodyD / 2 - 2}px) rotateX(${capeLift}deg)`,
              }}
            >
              <div
                style={{
                  width: bodyW + 6,
                  height: bodyH + 26,
                  background: `linear-gradient(180deg, ${cape.bgFrom} 0%, ${cape.bgTo} 100%)`,
                  border: `1px solid rgba(255,255,255,0.16)`,
                  transform: 'rotateY(180deg)',
                }}
                className="relative flex items-center justify-center shadow-2xl overflow-hidden"
              >
                {cape.usesLogo ? (
                  <img
                    src={STREET_CLIENT_LOGO_URL}
                    alt="Street Client cape emblem"
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 object-contain"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-2">
                    <div
                      className="w-7 h-7 rotate-45 border-2"
                      style={{ borderColor: cape.accent }}
                    />
                    <div
                      className="w-9 h-1"
                      style={{ backgroundColor: cape.accent }}
                    />
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* LEGS */}
        <div
          className="flex items-start justify-center"
          style={{ transformStyle: 'preserve-3d' }}
        >
          {/* RIGHT LEG */}
          <div
            style={{
              transformStyle: 'preserve-3d',
              transformOrigin: 'center top',
              transform: `rotateX(${swing}deg)`,
            }}
          >
            <VoxelBox
              w={legW}
              h={legH}
              d={bodyD}
              baseColor={skin.pantsColor}
              faces={
                sliced
                  ? {
                      front: imgFace(sliced.legFront),
                      back: imgFace(sliced.legBack),
                      left: imgFace(sliced.legFront),
                      right: imgFace(sliced.legBack),
                    }
                  : {
                      front: (
                        <div className="w-full h-full flex flex-col justify-end">
                          <div className="h-[18%] bg-zinc-950" />
                          <div
                            className="h-[7%]"
                            style={{ backgroundColor: skin.accentColor }}
                          />
                        </div>
                      ),
                      back: (
                        <div className="w-full h-full flex flex-col justify-end">
                          <div className="h-[18%] bg-zinc-950" />
                          <div
                            className="h-[7%]"
                            style={{ backgroundColor: skin.accentColor }}
                          />
                        </div>
                      ),
                    }
              }
            />
          </div>

          {/* LEFT LEG */}
          <div
            style={{
              transformStyle: 'preserve-3d',
              transformOrigin: 'center top',
              transform: `rotateX(${-swing}deg)`,
            }}
          >
            <VoxelBox
              w={legW}
              h={legH}
              d={bodyD}
              baseColor={skin.pantsColor}
              faces={
                sliced
                  ? {
                      front: imgFace(sliced.legFront),
                      back: imgFace(sliced.legBack),
                      left: imgFace(sliced.legFront),
                      right: imgFace(sliced.legBack),
                    }
                  : {
                      front: (
                        <div className="w-full h-full flex flex-col justify-end">
                          <div className="h-[18%] bg-zinc-950" />
                          <div
                            className="h-[7%]"
                            style={{ backgroundColor: skin.accentColor }}
                          />
                        </div>
                      ),
                      back: (
                        <div className="w-full h-full flex flex-col justify-end">
                          <div className="h-[18%] bg-zinc-950" />
                          <div
                            className="h-[7%]"
                            style={{ backgroundColor: skin.accentColor }}
                          />
                        </div>
                      ),
                    }
              }
            />
          </div>
        </div>
      </div>
    </div>
  );
};
