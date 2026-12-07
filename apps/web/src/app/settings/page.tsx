'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Volume2, VolumeX } from 'lucide-react';
import { LanguageToggle } from '@/components/LanguageToggle';
import { ZurtaLogo } from '@/components/ZurtaLogo';
import { useSocketInit } from '@/hooks/useSocket';
import { UI_TEXT } from '@/lib/i18n';
import { useGameStore } from '@/stores/useGameStore';

export default function SettingsPage() {
  useSocketInit();
  const language = useGameStore((s) => s.language);
  const soundEnabled = useGameStore((s) => s.soundEnabled);
  const setSoundEnabled = useGameStore((s) => s.setSoundEnabled);
  const savedNickname = useGameStore((s) => s.savedNickname);
  const setSavedNickname = useGameStore((s) => s.setSavedNickname);
  const t = UI_TEXT[language];

  return (
    <div className="min-h-screen flex flex-col">
      <header className="mx-auto w-full max-w-3xl px-4 py-5 flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-bold text-[#716C7D] hover:text-[#28243E]"
        >
          <ArrowLeft className="w-4 h-4" />
          {t.backHome}
        </Link>
        <ZurtaLogo size="sm" />
        <LanguageToggle />
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-6">
        <div className="w-full max-w-md rounded-[20px] bg-white p-6 sm:p-8 border border-[#EAE3D9] space-y-6">
          <h1 className="font-display text-2xl font-black text-[#28243E]">{t.settings}</h1>

          <div className="flex items-center justify-between rounded-[14px] bg-[#FFF8EE] p-4 border border-[#EAE3D9]">
            <span className="font-bold text-sm">{t.languageLabel}</span>
            <LanguageToggle />
          </div>

          <div className="flex items-center justify-between rounded-[14px] bg-[#FFF8EE] p-4 border border-[#EAE3D9]">
            <span className="font-bold text-sm">{t.soundEffects}</span>
            <button
              type="button"
              onClick={() => setSoundEnabled(!soundEnabled)}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-extrabold transition cursor-pointer ${
                soundEnabled ? 'bg-[#06D6A0] text-white' : 'bg-[#EAE3D9] text-[#716C7D]'
              }`}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              {soundEnabled ? 'ON' : 'OFF'}
            </button>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#716C7D] mb-1.5">
              {t.nickname}
            </label>
            <input
              type="text"
              value={savedNickname}
              maxLength={20}
              onChange={(e) => setSavedNickname(e.target.value)}
              placeholder={t.nicknamePlaceholder}
              className="w-full rounded-[14px] bg-[#FFF8EE] border border-[#EAE3D9] px-4 py-3 text-base font-semibold focus:outline-none focus:border-[#FF6B6B]"
            />
          </div>
        </div>
      </main>
    </div>
  );
}
