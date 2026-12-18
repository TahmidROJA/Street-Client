import { SkinItem } from '../types/launcher';

export interface SlicedSkinTextures {
  headFront: string;
  headBack: string;
  headLeft: string;
  headRight: string;
  headTop: string;
  headBottom: string;
  bodyFront: string;
  bodyBack: string;
  armFront: string;
  armBack: string;
  legFront: string;
  legBack: string;
  avatarHead: string;
}

function cropRegion(
  img: HTMLImageElement,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  overlay?: { sx: number; sy: number },
  scale = 8
): string {
  const canvas = document.createElement('canvas');
  canvas.width = sw * scale;
  canvas.height = sh * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
  if (overlay && img.height >= overlay.sy + sh) {
    ctx.drawImage(
      img,
      overlay.sx,
      overlay.sy,
      sw,
      sh,
      0,
      0,
      canvas.width,
      canvas.height
    );
  }
  return canvas.toDataURL('image/png');
}

/** Slices a real 64x64 or 64x32 Minecraft skin PNG into crisp pixel-art face textures */
export function sliceMinecraftSkinPng(dataUrl: string): Promise<SlicedSkinTextures> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (img.width < 64 || (img.height !== 64 && img.height !== 32)) {
        // Still allow non-standard square images gracefully by scaling onto 64x64
        const norm = document.createElement('canvas');
        norm.width = 64;
        norm.height = 64;
        const nctx = norm.getContext('2d');
        if (nctx) {
          nctx.imageSmoothingEnabled = false;
          nctx.drawImage(img, 0, 0, 64, 64);
          const normImg = new Image();
          normImg.onload = () => resolve(extractFromStandard(normImg));
          normImg.src = norm.toDataURL('image/png');
          return;
        }
      }
      resolve(extractFromStandard(img));
    };
    img.onerror = () => reject(new Error('Could not decode PNG skin file'));
    img.src = dataUrl;
  });
}

function extractFromStandard(img: HTMLImageElement): SlicedSkinTextures {
  const hasOverlay = img.height >= 64;
  return {
    headFront: cropRegion(img, 8, 8, 8, 8, { sx: 40, sy: 8 }),
    headBack: cropRegion(img, 24, 8, 8, 8, { sx: 56, sy: 8 }),
    headRight: cropRegion(img, 0, 8, 8, 8, { sx: 32, sy: 8 }),
    headLeft: cropRegion(img, 16, 8, 8, 8, { sx: 48, sy: 8 }),
    headTop: cropRegion(img, 8, 0, 8, 8, { sx: 40, sy: 0 }),
    headBottom: cropRegion(img, 16, 0, 8, 8, { sx: 48, sy: 0 }),
    bodyFront: cropRegion(img, 20, 20, 8, 12, hasOverlay ? { sx: 20, sy: 36 } : undefined),
    bodyBack: cropRegion(img, 32, 20, 8, 12, hasOverlay ? { sx: 32, sy: 36 } : undefined),
    armFront: cropRegion(img, 44, 20, 4, 12, hasOverlay ? { sx: 44, sy: 36 } : undefined),
    armBack: cropRegion(img, 52, 20, 4, 12, hasOverlay ? { sx: 52, sy: 36 } : undefined),
    legFront: cropRegion(img, 4, 20, 4, 12, hasOverlay ? { sx: 4, sy: 36 } : undefined),
    legBack: cropRegion(img, 12, 20, 4, 12, hasOverlay ? { sx: 12, sy: 36 } : undefined),
    avatarHead: cropRegion(img, 8, 8, 8, 8, { sx: 40, sy: 8 }, 8),
  };
}

/** Generates a genuine Minecraft Java Edition 64x64 PNG skin file from a SkinItem */
export function renderSkinToMinecraft64Png(skin: SkinItem): string {
  if (skin.customTextureUrl) return skin.customTextureUrl;

  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const fill = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };

  // Head base (0..32, 0..16)
  fill(0, 8, 32, 8, skin.skinTone);
  fill(8, 0, 8, 8, skin.hairColor); // top
  fill(16, 0, 8, 8, skin.skinTone); // bottom
  // Hair sides & back
  fill(0, 8, 8, 3, skin.hairColor);
  fill(16, 8, 8, 3, skin.hairColor);
  fill(24, 8, 8, 6, skin.hairColor);
  // Hair bangs + visor accent on front (8,8..16,16)
  fill(8, 8, 8, 2, skin.hairColor);
  fill(8, 9, 8, 1, skin.accentColor);
  // Eyes
  fill(9, 12, 1, 1, '#ffffff');
  fill(10, 12, 1, 1, skin.eyeColor);
  fill(13, 12, 1, 1, skin.eyeColor);
  fill(14, 12, 1, 1, '#ffffff');
  // Subtle mouth
  fill(11, 14, 2, 1, '#9c6244');

  // Torso (16..40, 16..32)
  fill(16, 16, 24, 16, skin.primaryColor);
  // Center hoodie zipper / stripe accent
  fill(23, 20, 2, 12, skin.accentColor);
  fill(20, 29, 8, 2, '#18181b');
  // Back accent block
  fill(34, 22, 4, 4, skin.accentColor);

  // Right Arm (40..56, 16..32) & Left Arm (32..48, 48..64)
  const armW = skin.model === 'slim' ? 3 : 4;
  const drawArm = (ox: number, oy: number) => {
    fill(ox, oy + 4, 16, 8, skin.primaryColor);
    fill(ox + 4, oy, armW * 2, 4, skin.primaryColor);
    fill(ox, oy + 12, 16, 4, skin.skinTone);
    fill(ox, oy + 10, 16, 2, skin.accentColor);
  };
  drawArm(40, 16);
  drawArm(32, 48);

  // Right Leg (0..16, 16..32) & Left Leg (16..32, 48..64)
  const drawLeg = (ox: number, oy: number) => {
    fill(ox, oy, 16, 16, skin.pantsColor);
    // Shoes
    fill(ox, oy + 13, 16, 3, '#18181b');
    fill(ox, oy + 15, 16, 1, skin.accentColor);
  };
  drawLeg(0, 16);
  drawLeg(16, 48);

  return canvas.toDataURL('image/png');
}

/** Extracts a crisp 64x64 avatar head PNG for a procedural SkinItem */
export function renderProceduralHeadAvatar(skin: SkinItem): string {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const p = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(x * 8, y * 8, w * 8, h * 8);
  };

  p(0, 0, 8, 8, skin.skinTone);
  p(0, 0, 8, 2, skin.hairColor);
  p(0, 2, 1, 2, skin.hairColor);
  p(7, 2, 1, 2, skin.hairColor);
  p(0, 1, 8, 1, skin.accentColor);
  p(1, 4, 1, 1, '#ffffff');
  p(2, 4, 1, 1, skin.eyeColor);
  p(5, 4, 1, 1, skin.eyeColor);
  p(6, 4, 1, 1, '#ffffff');
  p(3, 6, 2, 1, '#9c6244');

  return canvas.toDataURL('image/png');
}
