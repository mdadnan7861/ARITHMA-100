import React, { useState } from 'react';
import { AVATAR_OPTIONS, FRAME_OPTIONS } from '../data/cosmetics';

interface PlayerAvatarProps {
  avatarId: string;
  frameId?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_MAP = {
  sm: 'w-9 h-9',
  md: 'w-12 h-12',
  lg: 'w-16 h-16',
  xl: 'w-24 h-24',
};

export const PlayerAvatar: React.FC<PlayerAvatarProps> = ({
  avatarId,
  frameId = 'slate',
  size = 'md',
  className = '',
}) => {
  const [imgError, setImgError] = useState(false);
  const avatar = AVATAR_OPTIONS.find((a) => a.id === avatarId) || AVATAR_OPTIONS[0];
  const frame = FRAME_OPTIONS.find((f) => f.id === frameId) || FRAME_OPTIONS[0];

  const renderSvgCrest = () => {
    if (avatar.id === 'fibonacci') {
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full bg-[#131C31]" aria-hidden="true">
          <rect width="64" height="64" fill="#131C31" />
          <path
            d="M32 32 m0 -4 a4 4 0 1 1 -4 4 a8 8 0 1 1 8 8 a14 14 0 1 1 -14 -14 a22 22 0 1 1 22 22"
            fill="none"
            stroke="#F97316"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <circle cx="32" cy="32" r="2.5" fill="#FDE68A" />
        </svg>
      );
    }
    if (avatar.id === 'tesseract') {
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full bg-[#0E172A]" aria-hidden="true">
          <rect x="12" y="12" width="40" height="40" fill="none" stroke="#38BDF8" strokeWidth="2" />
          <rect x="22" y="22" width="20" height="20" fill="none" stroke="#BAE6FD" strokeWidth="2" />
          <line x1="12" y1="12" x2="22" y2="22" stroke="#38BDF8" strokeWidth="1.5" />
          <line x1="52" y1="12" x2="42" y2="22" stroke="#38BDF8" strokeWidth="1.5" />
          <line x1="12" y1="52" x2="22" y2="42" stroke="#38BDF8" strokeWidth="1.5" />
          <line x1="52" y1="52" x2="42" y2="42" stroke="#38BDF8" strokeWidth="1.5" />
        </svg>
      );
    }
    // Default Sigma crest or fallback
    return (
      <svg viewBox="0 0 64 64" className="w-full h-full bg-[#151F34]" aria-hidden="true">
        <polygon
          points="32,6 56,19 56,45 32,58 8,45 8,19"
          fill="none"
          stroke={avatar.accentHex}
          strokeWidth="2"
        />
        <path
          d="M42 20 H22 L33 32 L22 44 H42"
          fill="none"
          stroke="#F8FAFC"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  };

  return (
    <div
      className={`relative rounded-full overflow-hidden border-2 shrink-0 bg-[#151E32] ${frame.borderClass} ${SIZE_MAP[size]} ${className}`}
    >
      {avatar.imageUrl && !imgError ? (
        <img
          src={avatar.imageUrl}
          alt={avatar.name}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        renderSvgCrest()
      )}
    </div>
  );
};
