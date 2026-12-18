import React from 'react';

export const STREET_CLIENT_LOGO_URL = '/assets/aistudio/images__3__5acf1084.jpg';

interface BrandMarkProps {
  size?: number;
  className?: string;
}

/** Uploaded Street Client SC lightning logo inside a sleek dark Windows icon frame */
export const StreetLogoMark: React.FC<BrandMarkProps> = ({ size = 24, className = '' }) => (
  <span
    style={{ width: size, height: size }}
    className={`relative inline-flex items-center justify-center rounded-lg bg-black border border-white/15 overflow-hidden shrink-0 shadow-sm ${className}`}
  >
    <img
      src={STREET_CLIENT_LOGO_URL}
      alt="Street Client logo"
      referrerPolicy="no-referrer"
      className="w-full h-full object-cover scale-[1.28]"
    />
  </span>
);

/** Hero Street Client emblem for the Windows Setup.exe wizard using the uploaded SC logo */
export const StreetSetupEmblem: React.FC = () => (
  <div className="flex flex-col items-center select-none">
    <div className="relative mb-3.5">
      <div
        className="absolute -inset-3 rounded-3xl opacity-35 blur-xl pointer-events-none"
        style={{
          background:
            'linear-gradient(120deg, rgba(56,189,248,0.65) 0%, rgba(249,115,22,0.65) 100%)',
        }}
      />
      <div className="relative w-32 h-24 rounded-2xl bg-black border border-white/15 shadow-2xl overflow-hidden flex items-center justify-center">
        <img
          src={STREET_CLIENT_LOGO_URL}
          alt="Street Client"
          referrerPolicy="no-referrer"
          className="w-full h-full object-contain scale-[1.22]"
        />
      </div>
    </div>
    <div
      className="font-extrabold tracking-tight text-center leading-none"
      style={{ fontFamily: 'var(--font-display)' }}
    >
      <div className="text-[22px] text-white tracking-[0.06em] uppercase">
        Street Client
      </div>
    </div>
  </div>
);

interface PixelAvatarProps {
  username: string;
  primary?: string;
  accent?: string;
  eyeColor?: string;
  customHeadUrl?: string;
  size?: number;
  className?: string;
}

/** Crisp 8x8 Minecraft-style voxel head avatar (uses real uploaded PNG skin head when equipped) */
export const PixelAvatar: React.FC<PixelAvatarProps> = ({
  username,
  primary = '#38bdf8',
  accent = '#1e293b',
  eyeColor = '#f8fafc',
  customHeadUrl,
  size = 24,
  className = '',
}) => {
  if (customHeadUrl) {
    return (
      <img
        src={customHeadUrl}
        alt={`${username} skin head`}
        width={size}
        height={size}
        referrerPolicy="no-referrer"
        style={{ width: size, height: size, imageRendering: 'pixelated' }}
        className={`rounded-[5px] shrink-0 object-cover border border-white/10 ${className}`}
      />
    );
  }

  let hash = 0;
  for (let i = 0; i < username.length; i++) {
    hash = (hash * 31 + username.charCodeAt(i)) | 0;
  }
  const hasBeard = Math.abs(hash) % 3 === 0;
  const hairHeight = (Math.abs(hash) % 2) + 2;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 8 8"
      shapeRendering="crispEdges"
      className={`rounded-[5px] shrink-0 overflow-hidden ${className}`}
      aria-label={`${username} avatar`}
    >
      <rect x="0" y="0" width="8" height="8" fill="#d9a57e" />
      <rect x="0" y="6" width="8" height="2" fill="#c79169" />
      <rect x="3" y="4" width="2" height="1" fill="#c79169" />
      <rect x="0" y="0" width="8" height={hairHeight} fill={accent} />
      <rect x="0" y={hairHeight} width="1" height="2" fill={accent} />
      <rect x="7" y={hairHeight} width="1" height="2" fill={accent} />
      <rect x="0" y="1" width="8" height="1" fill={primary} />
      <rect x="1" y="4" width="1" height="1" fill={eyeColor} />
      <rect x="2" y="4" width="1" height="1" fill={accent} />
      <rect x="5" y="4" width="1" height="1" fill={accent} />
      <rect x="6" y="4" width="1" height="1" fill={eyeColor} />
      {hasBeard ? (
        <>
          <rect x="2" y="6" width="4" height="2" fill={accent} />
          <rect x="3" y="6" width="2" height="1" fill="#b37854" />
        </>
      ) : (
        <rect x="3" y="6" width="2" height="1" fill="#9c6244" />
      )}
    </svg>
  );
};
