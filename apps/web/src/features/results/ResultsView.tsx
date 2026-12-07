'use client';

import React from 'react';
import Link from 'next/link';
import { Crown, Home, RotateCw, Trophy } from 'lucide-react';
import type { RoomPublicState } from '@zurta/shared';
import { DrawingCanvas } from '@/features/drawing/DrawingCanvas';
import { getSocket } from '@/hooks/useSocket';
import { UI_TEXT } from '@/lib/i18n';
import { useGameStore } from '@/stores/useGameStore';

interface ResultsViewProps {
  room: RoomPublicState;
  playerId: string;
}

export function ResultsView({ room, playerId }: ResultsViewProps) {
  const language = useGameStore((s) => s.language);
  const t = UI_TEXT[language];
  const me = room.players.find((p) => p.id === playerId);
  const isHost = Boolean(me?.isHost);

  const leaderboard = room.results?.leaderboard ?? [];
  const recaps = room.results?.recaps ?? [];
  const winner = leaderboard[0];

  const handleRematch = () => {
    getSocket().emit('game:rematch', {});
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 space-y-6">
      {/* Winner Hero */}
      <div className="rounded-[20px] bg-[#28243E] text-white p-6 sm:p-8 text-center relative overflow-hidden">
        <div className="inline-flex items-center gap-2 rounded-full bg-[#FFD166] text-[#28243E] px-4 py-1 text-xs font-extrabold uppercase tracking-wider mb-3">
          <Trophy className="w-4 h-4" />
          {t.resultsTitle}
        </div>
        {winner && (
          <div className="space-y-1">
            <div className="flex items-center justify-center gap-2">
              <Crown className="w-7 h-7 text-[#FFD166]" />
              <h1 className="font-display text-3xl sm:text-4xl font-black">
                {winner.nickname}
              </h1>
            </div>
            <p className="text-sm text-white/80 font-semibold tabular-nums">
              {t.winnerLabel} · {winner.score} pts
            </p>
          </div>
        )}

        {/* Action Buttons */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {isHost ? (
            <button
              type="button"
              onClick={handleRematch}
              className="inline-flex items-center gap-2 rounded-[14px] bg-[#FF6B6B] px-6 py-3 font-display font-extrabold text-white hover:opacity-95 transition cursor-pointer"
            >
              <RotateCw className="w-4 h-4" />
              {t.playAgain}
            </button>
          ) : (
            <span className="rounded-full bg-white/10 px-4 py-2 text-xs font-semibold text-white/80">
              {t.waitingRematch}
            </span>
          )}
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-[14px] bg-white/15 px-5 py-3 font-bold text-white hover:bg-white/25 transition"
          >
            <Home className="w-4 h-4" />
            {t.backHome}
          </Link>
        </div>
      </div>

      {/* Leaderboard */}
      <div className="rounded-[20px] bg-white p-5 sm:p-6 border border-[#EAE3D9]">
        <div className="space-y-2.5">
          {leaderboard.map((entry) => (
            <div
              key={entry.playerId}
              className={`flex items-center justify-between rounded-[14px] px-4 py-3 border ${
                entry.rank === 1
                  ? 'bg-[#FFD166]/20 border-[#FFD166]'
                  : 'bg-[#FFF8EE]/60 border-[#EAE3D9]'
              }`}
            >
              <div className="flex items-center gap-3">
                <span className="w-7 font-display font-black text-lg tabular-nums text-[#716C7D]">
                  #{entry.rank}
                </span>
                <div
                  className="w-9 h-9 rounded-full flex items-center justify-center font-display font-black text-white"
                  style={{ backgroundColor: entry.avatarColor }}
                >
                  {entry.nickname.slice(0, 1).toUpperCase()}
                </div>
                <div>
                  <div className="font-bold text-sm">{entry.nickname}</div>
                  <div className="text-xs text-[#716C7D] tabular-nums">
                    {entry.correctGuesses} {language === 'mn' ? 'зөв таалт' : 'correct'}
                  </div>
                </div>
              </div>
              <div className="font-display text-xl font-black tabular-nums text-[#28243E]">
                {entry.score}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Round Drawings Recap */}
      {recaps.length > 0 && (
        <div className="space-y-3">
          <h2 className="font-display text-xl font-extrabold text-[#28243E]">
            {t.roundRecapTitle}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {recaps.map((recap) => (
              <div
                key={recap.roundNumber}
                className="rounded-[20px] bg-white p-3.5 border border-[#EAE3D9] space-y-2.5"
              >
                <DrawingCanvas strokes={recap.strokes} canDraw={false} readOnlyPreview />
                <div className="flex items-center justify-between px-1">
                  <div>
                    <div className="font-display font-extrabold text-sm text-[#FF6B6B]">
                      {recap.wordMn} · {recap.wordEn}
                    </div>
                    <div className="text-xs text-[#716C7D]">
                      {t.roundLabel} {recap.roundNumber} · {recap.drawerNickname}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
