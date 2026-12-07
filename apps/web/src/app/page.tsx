'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { HelpCircle, Pencil, Play, Settings, Sparkles, Users } from 'lucide-react';
import { HowToPlayModal } from '@/components/HowToPlayModal';
import { LanguageToggle } from '@/components/LanguageToggle';
import { ZurtaLogo } from '@/components/ZurtaLogo';
import { useSocketInit } from '@/hooks/useSocket';
import { UI_TEXT } from '@/lib/i18n';
import { useGameStore } from '@/stores/useGameStore';

export default function HomePage() {
  useSocketInit();
  const language = useGameStore((s) => s.language);
  const t = UI_TEXT[language];
  const [howToOpen, setHowToOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Navbar */}
      <header className="mx-auto w-full max-w-5xl px-4 py-5 flex items-center justify-between">
        <ZurtaLogo variant="light" size="sm" />
        <div className="flex items-center gap-2">
          <LanguageToggle />
          <Link
            href="/settings"
            aria-label={t.settings}
            className="p-2 rounded-full bg-white border border-[#EAE3D9] text-[#716C7D] hover:text-[#28243E] transition"
          >
            <Settings className="w-4 h-4" />
          </Link>
        </div>
      </header>

      {/* Hero */}
      <main className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-2xl text-center space-y-8">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#FFD166]/35 border border-[#FFD166] px-4 py-1.5 text-xs font-extrabold text-[#28243E]">
              <Sparkles className="w-3.5 h-3.5 text-[#FF6B6B]" />
              <span>{t.noArtSkills}</span>
            </div>

            <div className="flex justify-center pt-2">
              <ZurtaLogo variant="light" size="lg" />
            </div>

            <h1 className="font-display text-3xl sm:text-5xl font-black text-[#28243E] tracking-tight">
              {t.tagline}
            </h1>

            <p className="mx-auto max-w-lg text-base sm:text-lg text-[#716C7D] font-medium">
              {t.subTagline}
            </p>
          </div>

          {/* Primary CTAs */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3.5">
            <Link
              href="/create"
              className="inline-flex items-center justify-center gap-2.5 rounded-[14px] bg-[#FF6B6B] px-8 py-4 font-display text-lg font-extrabold text-white hover:opacity-95 transition"
            >
              <Pencil className="w-5 h-5" />
              {t.createRoom}
            </Link>

            <Link
              href="/join"
              className="inline-flex items-center justify-center gap-2.5 rounded-[14px] bg-[#5B8CFF] px-8 py-4 font-display text-lg font-extrabold text-white hover:opacity-95 transition"
            >
              <Users className="w-5 h-5" />
              {t.joinRoom}
            </Link>
          </div>

          {/* Secondary Action */}
          <div>
            <button
              type="button"
              onClick={() => setHowToOpen(true)}
              className="inline-flex items-center gap-2 rounded-full bg-white border border-[#EAE3D9] px-5 py-2.5 text-sm font-bold text-[#28243E] hover:bg-[#EAE3D9]/40 transition cursor-pointer"
            >
              <HelpCircle className="w-4 h-4 text-[#A78BFA]" />
              {t.howToPlay}
            </button>
          </div>

          {/* Mode Cards Preview */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-left pt-2">
            <div className="rounded-[20px] bg-white p-5 border border-[#EAE3D9]">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#06D6A0]/15 text-[#059669] px-3 py-1 text-xs font-extrabold mb-2.5">
                <Play className="w-3 h-3 fill-current" />
                MVP Ready
              </div>
              <h2 className="font-display text-lg font-extrabold text-[#28243E]">
                {t.classicMode}
              </h2>
              <p className="text-sm text-[#716C7D] mt-1">{t.classicDesc}</p>
            </div>

            <div className="rounded-[20px] bg-white/70 p-5 border border-[#EAE3D9]">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#A78BFA]/15 text-[#6D28D9] px-3 py-1 text-xs font-extrabold mb-2.5">
                Phase 4
              </div>
              <h2 className="font-display text-lg font-extrabold text-[#28243E]">
                {t.telephoneMode}
              </h2>
              <p className="text-sm text-[#716C7D] mt-1">{t.telephoneDesc}</p>
            </div>
          </div>
        </div>
      </main>

      <HowToPlayModal open={howToOpen} onClose={() => setHowToOpen(false)} />
    </div>
  );
}
