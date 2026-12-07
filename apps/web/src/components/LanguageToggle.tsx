'use client';

import React from 'react';
import { Globe } from 'lucide-react';
import { useGameStore } from '@/stores/useGameStore';

export function LanguageToggle() {
  const language = useGameStore((s) => s.language);
  const setLanguage = useGameStore((s) => s.setLanguage);

  return (
    <div className="inline-flex items-center gap-1 rounded-full bg-white border border-[#EAE3D9] p-1">
      <span className="pl-2 pr-1 text-[#716C7D]" aria-hidden="true">
        <Globe className="w-4 h-4" />
      </span>
      <button
        type="button"
        onClick={() => setLanguage('mn')}
        className={`px-3 py-1 rounded-full text-xs font-bold transition cursor-pointer ${
          language === 'mn'
            ? 'bg-[#28243E] text-white'
            : 'text-[#716C7D] hover:text-[#28243E]'
        }`}
      >
        МН
      </button>
      <button
        type="button"
        onClick={() => setLanguage('en')}
        className={`px-3 py-1 rounded-full text-xs font-bold transition cursor-pointer ${
          language === 'en'
            ? 'bg-[#28243E] text-white'
            : 'text-[#716C7D] hover:text-[#28243E]'
        }`}
      >
        EN
      </button>
    </div>
  );
}
