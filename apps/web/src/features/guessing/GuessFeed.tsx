'use client';

import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Send } from 'lucide-react';
import type { GuessMessage } from '@zurta/shared';
import { getSocket } from '@/hooks/useSocket';
import { UI_TEXT } from '@/lib/i18n';
import { useGameStore } from '@/stores/useGameStore';

interface GuessFeedProps {
  roundId: string | null;
  guesses: GuessMessage[];
  isDrawer: boolean;
  hasGuessed: boolean;
  acceptingGuesses: boolean;
}

export function GuessFeed({
  roundId,
  guesses,
  isDrawer,
  hasGuessed,
  acceptingGuesses,
}: GuessFeedProps) {
  const language = useGameStore((s) => s.language);
  const t = UI_TEXT[language];
  const [text, setText] = useState('');
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [guesses.length]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roundId || !text.trim() || isDrawer || hasGuessed || !acceptingGuesses) return;

    const trimmed = text.trim();
    setText('');
    setFeedbackError(null);
    getSocket().emit('guess:submit', { roundId, text: trimmed }, (res) => {
      if (!res.ok) {
        setFeedbackError(res.message);
      }
    });
  };

  return (
    <div className="flex flex-col rounded-[20px] bg-white border border-[#EAE3D9] overflow-hidden h-full min-h-[260px] lg:min-h-[460px]">
      <div className="px-4 py-3 border-b border-[#EAE3D9] flex items-center justify-between bg-[#FFF8EE]/60">
        <h3 className="font-display font-extrabold text-sm uppercase tracking-wider text-[#28243E]">
          {language === 'mn' ? 'Шууд таамгууд' : 'Live Guesses'}
        </h3>
        <span className="text-xs font-semibold text-[#716C7D] tabular-nums">
          {guesses.length}
        </span>
      </div>

      {/* Answer Input placed high on mobile visibility, or right below header on mobile; flex-col */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-3 space-y-2 max-h-[220px] lg:max-h-[380px]">
        {guesses.length === 0 && (
          <p className="text-xs text-[#716C7D] text-center py-8">
            {language === 'mn'
              ? 'Эхний таамгаа бичээрэй!'
              : 'Be the first to type a guess!'}
          </p>
        )}

        {guesses.map((g) =>
          g.correct ? (
            <div
              key={g.id}
              className="flex items-center justify-between gap-2 rounded-xl bg-[#06D6A0]/15 px-3 py-2 text-xs font-bold text-[#047857] animate-pop-in"
            >
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                {g.nickname} {t.correctGuessToast}
              </span>
              <span className="tabular-nums font-extrabold">+{g.pointsAwarded}</span>
            </div>
          ) : (
            <div
              key={g.id}
              className="rounded-xl bg-[#FFF8EE] px-3 py-1.5 text-sm text-[#28243E]"
            >
              <span className="font-bold mr-1.5">{g.nickname}:</span>
              <span className="text-[#28243E]/90 break-words">{g.text}</span>
            </div>
          ),
        )}
      </div>

      <div className="p-3 border-t border-[#EAE3D9] bg-white">
        {feedbackError && (
          <p className="text-xs font-bold text-[#FF6B6B] mb-1.5">{feedbackError}</p>
        )}

        {isDrawer ? (
          <div className="rounded-[12px] bg-[#A78BFA]/15 px-3 py-2.5 text-xs font-bold text-[#5B21B6] text-center">
            {t.drawerNoGuess}
          </div>
        ) : hasGuessed ? (
          <div className="rounded-[12px] bg-[#06D6A0]/15 px-3 py-2.5 text-xs font-bold text-[#047857] text-center">
            {t.guessedBanner}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex items-center gap-2">
            <input
              type="text"
              value={text}
              maxLength={80}
              disabled={!acceptingGuesses}
              onChange={(e) => setText(e.target.value)}
              placeholder={t.guessPlaceholder}
              className="flex-1 min-w-0 rounded-[12px] bg-[#FFF8EE] border border-[#EAE3D9] px-3.5 py-2.5 text-sm font-medium focus:outline-none focus:border-[#5B8CFF] disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={!acceptingGuesses || !text.trim()}
              className="inline-flex items-center gap-1.5 rounded-[12px] bg-[#5B8CFF] px-4 py-2.5 text-sm font-extrabold text-white hover:opacity-95 disabled:opacity-45 transition cursor-pointer shrink-0"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">{t.send}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
