'use client';

import React, { useEffect, useState } from 'react';
import { Clock, Lightbulb, Pencil, Sparkles } from 'lucide-react';
import type { DrawStroke, RoomPublicState } from '@zurta/shared';
import { DrawingCanvas } from '@/features/drawing/DrawingCanvas';
import { GuessFeed } from '@/features/guessing/GuessFeed';
import { getSocket } from '@/hooks/useSocket';
import { CATEGORY_LABELS, UI_TEXT } from '@/lib/i18n';
import { useGameStore } from '@/stores/useGameStore';

interface GameViewProps {
  room: RoomPublicState;
  playerId: string;
}

export function GameView({ room, playerId }: GameViewProps) {
  const language = useGameStore((s) => s.language);
  const strokes = useGameStore((s) => s.strokes);
  const guesses = useGameStore((s) => s.guesses);
  const timer = useGameStore((s) => s.timer);
  const hints = useGameStore((s) => s.hints);
  const wordChoices = useGameStore((s) => s.wordChoices);

  const t = UI_TEXT[language];
  const me = room.players.find((p) => p.id === playerId);
  const drawer = room.players.find((p) => p.id === room.drawerId);
  const isDrawer = room.drawerId === playerId;
  const hasGuessed = Boolean(me?.hasGuessedCorrectly);

  const [secondsLeft, setSecondsLeft] = useState<number>(room.settings.drawTimeSeconds);

  useEffect(() => {
    if (!timer) return;
    const offset = timer.serverTime - Date.now();
    const update = () => {
      const remaining = Math.max(0, Math.ceil((timer.endsAt - (Date.now() + offset)) / 1000));
      setSecondsLeft(remaining);
    };
    update();
    const interval = setInterval(update, 250);
    return () => clearInterval(interval);
  }, [timer]);

  const handleSelectWord = (wordId: string) => {
    getSocket().emit('word:select', { wordId });
  };

  const handleStrokeComplete = (stroke: DrawStroke) => {
    if (!room.roundId) return;
    useGameStore.getState().appendStroke(stroke);
    getSocket().emit('drawing:stroke', { roundId: room.roundId, stroke });
  };

  const handleUndo = () => {
    if (!room.roundId) return;
    getSocket().emit('drawing:undo', { roundId: room.roundId });
  };

  const handleClear = () => {
    if (!room.roundId) return;
    useGameStore.getState().setStrokes([]);
    getSocket().emit('drawing:clear', { roundId: room.roundId });
  };

  const handleRevealHint = () => {
    if (!room.roundId) return;
    getSocket().emit('hint:reveal', { roundId: room.roundId });
  };

  const drawerPromptText =
    room.selectedWordForDrawer &&
    (room.settings.language === 'mn'
      ? `${room.selectedWordForDrawer.mn} (${room.selectedWordForDrawer.en})`
      : `${room.selectedWordForDrawer.en} (${room.selectedWordForDrawer.mn})`);

  return (
    <div className="mx-auto max-w-6xl px-3 sm:px-4 py-3 sm:py-5 space-y-3 sm:space-y-4">
      {/* Top Game HUD */}
      <div className="rounded-[18px] bg-white px-4 py-3 border border-[#EAE3D9] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-display font-black text-base tabular-nums ${
              secondsLeft <= 10 && room.phase === 'GUESSING'
                ? 'bg-[#FF6B6B] text-white animate-pulse'
                : 'bg-[#FFF8EE] text-[#28243E] border border-[#EAE3D9]'
            }`}
          >
            <Clock className="w-4 h-4" />
            {String(Math.floor(secondsLeft / 60)).padStart(2, '0')}:
            {String(secondsLeft % 60).padStart(2, '0')}
          </div>

          <div className="text-sm font-bold text-[#716C7D] tabular-nums">
            {t.roundLabel}{' '}
            <span className="text-[#28243E] font-extrabold">
              {room.currentRound} / {room.totalRounds}
            </span>
          </div>
        </div>

        {/* Center Word / Hint Banner */}
        <div className="flex flex-wrap items-center gap-2">
          {isDrawer && drawerPromptText ? (
            <div className="inline-flex items-center gap-2 rounded-full bg-[#FFD166]/35 border border-[#FFD166] px-4 py-1.5 text-sm font-extrabold text-[#28243E]">
              <Pencil className="w-4 h-4 text-[#FF6B6B]" />
              <span className="text-xs font-semibold text-[#716C7D]">{t.drawPrompt}</span>
              <span>{drawerPromptText}</span>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              {drawer && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF8EE] border border-[#EAE3D9] px-3 py-1 text-xs font-bold">
                  <Pencil className="w-3.5 h-3.5 text-[#FF6B6B]" />
                  {drawer.nickname}
                </span>
              )}
              {hints.category && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#A78BFA]/15 text-[#5B21B6] px-3 py-1 text-xs font-bold">
                  {t.categoryHint}: {CATEGORY_LABELS[language][hints.category]}
                </span>
              )}
              {hints.maskedWord && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#5B8CFF]/15 text-[#1D4ED8] px-3 py-1 text-xs font-extrabold tracking-widest">
                  {hints.maskedWord}
                </span>
              )}
            </div>
          )}

          {isDrawer &&
            room.phase === 'GUESSING' &&
            hints.revealedCount < hints.maxHints && (
              <button
                type="button"
                onClick={handleRevealHint}
                className="inline-flex items-center gap-1 rounded-full bg-[#A78BFA] px-3 py-1.5 text-xs font-extrabold text-white hover:opacity-95 transition cursor-pointer"
              >
                <Lightbulb className="w-3.5 h-3.5" />
                {t.revealHint} ({hints.revealedCount}/{hints.maxHints})
              </button>
            )}
        </div>
      </div>

      {/* Main Play Area: Canvas + Guesses */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-8 relative">
          <DrawingCanvas
            strokes={strokes}
            canDraw={isDrawer && room.phase === 'GUESSING'}
            onStrokeComplete={handleStrokeComplete}
            onUndo={handleUndo}
            onClear={handleClear}
          />

          {/* WORD_SELECTION overlay */}
          {room.phase === 'WORD_SELECTION' && (
            <div className="absolute inset-0 z-20 rounded-[20px] bg-[#28243E]/75 backdrop-blur-xs flex items-center justify-center p-4">
              {isDrawer ? (
                <div className="w-full max-w-md rounded-[20px] bg-white p-6 text-center space-y-4 animate-pop-in">
                  <h3 className="font-display text-2xl font-extrabold text-[#28243E]">
                    {t.pickWordTitle}
                  </h3>
                  <div className="grid grid-cols-1 gap-2.5">
                    {wordChoices.map((choice) => (
                      <button
                        key={choice.id}
                        type="button"
                        onClick={() => handleSelectWord(choice.id)}
                        className="flex items-center justify-between rounded-[14px] bg-[#FFF8EE] border-2 border-[#EAE3D9] hover:border-[#FF6B6B] px-4 py-3 text-left transition cursor-pointer group"
                      >
                        <div>
                          <div className="font-display text-lg font-black text-[#28243E] group-hover:text-[#FF6B6B]">
                            {room.settings.language === 'mn' ? choice.mn : choice.en}
                          </div>
                          <div className="text-xs font-medium text-[#716C7D]">
                            {room.settings.language === 'mn' ? choice.en : choice.mn}
                          </div>
                        </div>
                        <span className="rounded-full bg-white border border-[#EAE3D9] px-2.5 py-1 text-[11px] font-bold text-[#716C7D]">
                          {CATEGORY_LABELS[language][choice.category]}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="rounded-[20px] bg-white px-6 py-5 text-center max-w-sm animate-pop-in">
                  <Sparkles className="w-8 h-8 text-[#FFD166] mx-auto mb-2" />
                  <h3 className="font-display text-xl font-extrabold">{t.waitingWordTitle}</h3>
                  <p className="text-sm text-[#716C7D] mt-1">
                    <span className="font-bold text-[#28243E]">{drawer?.nickname}</span>{' '}
                    {t.isChoosingWord}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* REVEAL overlay */}
          {room.phase === 'REVEAL' && room.revealedWord && (
            <div className="absolute inset-0 z-20 rounded-[20px] bg-[#28243E]/75 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="w-full max-w-md rounded-[20px] bg-white p-6 text-center space-y-4 animate-pop-in">
                <p className="text-xs font-bold uppercase tracking-wider text-[#716C7D]">
                  {t.roundRevealTitle}
                </p>
                <div>
                  <div className="font-display text-3xl font-black text-[#FF6B6B]">
                    {room.revealedWord.mn}
                  </div>
                  <div className="text-sm font-bold text-[#716C7D] mt-0.5">
                    {room.revealedWord.en}
                  </div>
                </div>
                <div className="space-y-1.5 text-left max-h-40 overflow-y-auto">
                  {[...room.players]
                    .sort((a, b) => b.roundScore - a.roundScore)
                    .map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between rounded-xl bg-[#FFF8EE] px-3 py-1.5 text-sm"
                      >
                        <span className="font-bold">{p.nickname}</span>
                        <span
                          className={`font-extrabold tabular-nums ${
                            p.roundScore > 0 ? 'text-[#059669]' : 'text-[#716C7D]'
                          }`}
                        >
                          +{p.roundScore}
                        </span>
                      </div>
                    ))}
                </div>
                <p className="text-xs font-semibold text-[#716C7D]">{t.nextRoundSoon}</p>
              </div>
            </div>
          )}
        </div>

        {/* Guess Feed Column */}
        <div className="lg:col-span-4">
          <GuessFeed
            roundId={room.roundId}
            guesses={guesses}
            isDrawer={isDrawer}
            hasGuessed={hasGuessed}
            acceptingGuesses={room.phase === 'GUESSING'}
          />
        </div>
      </div>

      {/* Compact Player Score Strip */}
      <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
        {[...room.players]
          .sort((a, b) => b.score - a.score)
          .map((p) => {
            const drawingNow = p.id === room.drawerId;
            return (
              <div
                key={p.id}
                className={`flex items-center gap-2.5 rounded-[14px] px-3.5 py-2 border shrink-0 transition ${
                  p.hasGuessedCorrectly
                    ? 'bg-[#06D6A0]/15 border-[#06D6A0]'
                    : drawingNow
                      ? 'bg-[#FFD166]/25 border-[#FFD166]'
                      : 'bg-white border-[#EAE3D9]'
                } ${!p.connected ? 'opacity-50' : ''}`}
              >
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-black text-white"
                  style={{ backgroundColor: p.avatarColor }}
                >
                  {p.nickname.slice(0, 1).toUpperCase()}
                </div>
                <div>
                  <div className="text-xs font-bold flex items-center gap-1">
                    {p.nickname}
                    {drawingNow && <Pencil className="w-3 h-3 text-[#FF6B6B]" />}
                  </div>
                  <div className="text-xs font-extrabold tabular-nums text-[#716C7D]">
                    {p.score} pts
                  </div>
                </div>
              </div>
            );
          })}
      </div>
    </div>
  );
}
