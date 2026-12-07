import React from 'react';

interface ZurtaLogoProps {
  variant?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg';
}

export function ZurtaLogo({ variant = 'light', size = 'md' }: ZurtaLogoProps) {
  const sizes = {
    sm: 'text-2xl',
    md: 'text-3xl',
    lg: 'text-5xl sm:text-6xl',
  };

  const iconSizes = {
    sm: 28,
    md: 36,
    lg: 52,
  };

  const textColor = variant === 'dark' ? 'text-white' : 'text-[#28243E]';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      {/* Playful Z brush-stroke app mark */}
      <svg
        width={iconSizes[size]}
        height={iconSizes[size]}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0 drop-shadow-sm"
        aria-hidden="true"
      >
        <rect width="64" height="64" rx="18" fill="#FF6B6B" />
        <path
          d="M17 20C27 18.5 38 19 46 20.5C36 28.5 27 35.5 18 43.5C28 44 38 43 47 42"
          stroke="#FFF8EE"
          strokeWidth="6.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="48" cy="18" r="5" fill="#FFD166" />
        <circle cx="17" cy="45" r="3.5" fill="#06D6A0" />
      </svg>

      <span
        className={`font-display font-black tracking-tight ${sizes[size]} ${textColor} inline-flex items-baseline`}
      >
        <span className="text-[#FF6B6B]">Z</span>
        <span>URT</span>
        <span className="relative inline-block">
          A
          <svg
            width="10"
            height="10"
            viewBox="0 0 12 12"
            className="absolute left-1/2 -translate-x-1/2 bottom-[24%] pointer-events-none"
            aria-hidden="true"
          >
            <path
              d="M6 0.5L7.6 4.1L11.5 4.5L8.5 7.1L9.4 11L6 8.9L2.6 11L3.5 7.1L0.5 4.5L4.4 4.1L6 0.5Z"
              fill="#FFD166"
            />
          </svg>
        </span>
        <span className="text-[#06D6A0]">!</span>
      </span>
    </div>
  );
}
