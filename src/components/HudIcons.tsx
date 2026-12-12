import React from 'react';

interface IconProps {
  className?: string;
}

export const CoinIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
    <circle cx="12" cy="12" r="10" fill="#1b2634" />
    <circle cx="12" cy="12" r="8.5" fill="#f59e0b" />
    <circle cx="12" cy="12" r="6.3" fill="#fcd34d" />
    <path
      d="M12 7.5v9M14.2 9.7c0-1-1-1.6-2.2-1.6s-2.2.6-2.2 1.6c0 1.2 1.1 1.5 2.2 1.8 1.1.3 2.2.6 2.2 1.8 0 1-1 1.6-2.2 1.6s-2.2-.6-2.2-1.6"
      stroke="#7c3e08"
      strokeWidth="1.7"
      strokeLinecap="round"
    />
  </svg>
);

export const SnowflakeIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
    <circle cx="12" cy="12" r="10" fill="#182738" />
    <path
      d="M12 4.5v15M5.5 8.25l13 7.5M18.5 8.25l-13 7.5"
      stroke="#bfe3ff"
      strokeWidth="2"
      strokeLinecap="round"
    />
    <circle cx="12" cy="12" r="2.2" fill="#ffffff" />
  </svg>
);

export const WrenchIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
    <path
      d="M14.7 6.3a4.5 4.5 0 0 0 5.6 5.6l-8.4 8.4a2.2 2.2 0 0 1-3.1-3.1l8.4-8.4a4.5 4.5 0 0 0-2.5-2.5Z"
      fill="#f5c26b"
      stroke="#192330"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <circle cx="10.2" cy="18.6" r="1.1" fill="#192330" />
  </svg>
);

export const SoundOnIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
    <path
      d="M4.5 9.5h4l5-4v13l-5-4h-4v-5Z"
      fill="#f5efe6"
      stroke="#192330"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    <path
      d="M16.5 8.8a4.2 4.2 0 0 1 0 6.4M19 6.5a7.5 7.5 0 0 1 0 11"
      stroke="#f5c26b"
      strokeWidth="2"
      strokeLinecap="round"
    />
  </svg>
);

export const SoundOffIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
    <path
      d="M4.5 9.5h4l5-4v13l-5-4h-4v-5Z"
      fill="#9aa8b8"
      stroke="#192330"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    <path d="M16.5 9.5l4.5 5M21 9.5l-4.5 5" stroke="#ef4444" strokeWidth="2.1" strokeLinecap="round" />
  </svg>
);

export const PauseIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
    <rect x="6" y="5" width="4.5" height="14" rx="1.2" fill="#f5efe6" stroke="#192330" strokeWidth="1.4" />
    <rect x="13.5" y="5" width="4.5" height="14" rx="1.2" fill="#f5efe6" stroke="#192330" strokeWidth="1.4" />
  </svg>
);

export const RestartIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
    <path
      d="M6.5 9A6.5 6.5 0 1 1 6 14.5"
      stroke="#f5efe6"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
    <path d="M4.5 5.5v4.2h4.2" stroke="#f5c26b" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const BoostBoltIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
    <path
      d="M13.5 2.5L5.5 13h5.5l-1 8.5L18.5 11H13l.5-8.5Z"
      fill="#fbbf24"
      stroke="#192330"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
  </svg>
);

export const UpgradeBadgeIcon: React.FC<{ id: string; className?: string }> = ({
  id,
  className = 'w-7 h-7',
}) => {
  switch (id) {
    case 'blade':
      return (
        <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
          <rect x="2" y="2" width="24" height="24" rx="6" fill="#233245" stroke="#53687e" strokeWidth="1.4" />
          <path d="M6 18c2-5 5-8 16-8l-2 9H6Z" fill="#f59e0b" stroke="#16202c" strokeWidth="1.5" />
          <path d="M10 18l3-7M15 18l3-7" stroke="#1e242c" strokeWidth="1.8" />
        </svg>
      );
    case 'engine':
      return (
        <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
          <rect x="2" y="2" width="24" height="24" rx="6" fill="#233245" stroke="#53687e" strokeWidth="1.4" />
          <rect x="7" y="10" width="14" height="10" rx="2" fill="#d9483b" stroke="#16202c" strokeWidth="1.5" />
          <path d="M10 7h8M14 7v3M5 13v4M23 13v4" stroke="#f5efe6" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'tires':
      return (
        <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
          <rect x="2" y="2" width="24" height="24" rx="6" fill="#233245" stroke="#53687e" strokeWidth="1.4" />
          <circle cx="14" cy="14" r="7.5" fill="#1c232d" stroke="#bfe3ff" strokeWidth="1.8" strokeDasharray="3 2" />
          <circle cx="14" cy="14" r="3.4" fill="#f5efe6" />
        </svg>
      );
    case 'turbo':
      return (
        <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
          <rect x="2" y="2" width="24" height="24" rx="6" fill="#233245" stroke="#53687e" strokeWidth="1.4" />
          <path d="M15.5 5L8 15h5.5l-1 8 7.5-10h-5.5l1-8Z" fill="#fbbf24" stroke="#16202c" strokeWidth="1.4" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
          <rect x="2" y="2" width="24" height="24" rx="6" fill="#233245" stroke="#53687e" strokeWidth="1.4" />
          <circle cx="14" cy="14" r="6.8" fill="#fbbf24" stroke="#16202c" strokeWidth="1.5" />
          <circle cx="14" cy="14" r="4" fill="#fde68a" />
        </svg>
      );
  }
};
