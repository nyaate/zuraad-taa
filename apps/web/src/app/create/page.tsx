'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Pencil } from 'lucide-react';
import { AVATAR_COLORS, type Difficulty, type Language } from '@zurta/shared';
import { LanguageToggle } from '@/components/LanguageToggle';
import { ZurtaLogo } from '@/components/ZurtaLogo';
import { getSocket, useSocketInit } from '@/hooks/useSocket';
import { UI_TEXT } from '@/lib/i18n';
import { useGameStore } from '@/stores/useGameStore';

export default function CreateRoomPage() {
  useSocketInit();
  const router = useRouter();
  const language = useGameStore((s) => s.language);
  const savedNickname = useGameStore((s) => s.savedNickname);
  const t = UI_TEXT[language];

  const [nickname, setNickname] = useState('');
  const [avatarColor, setAvatarColor] = useState<string>(AVATAR_COLORS[0]);
  const [rounds, setRounds] = useState(5);
  const [drawTimeSeconds, setDrawTimeSeconds] = useState(60);
  const [maxPlayers, setMaxPlayers] = useState(5);
  const [difficulty, setDifficulty] = useState<Difficulty>('mixed');
  const [wordLanguage, setWordLanguage] = useState<Language>(language);
  const [maxHints, setMaxHints] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (savedNickname && !nickname) {
      setNickname(savedNickname);
    }
  }, [savedNickname, nickname]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = nickname.trim();
    if (trimmed.length < 2) {
      setError(
        language === 'mn'
          ? 'Нэр дор хаяж 2 тэмдэгт байх ёстой'
          : 'Nickname must be at least 2 characters',
      );
      return;
    }

    setSubmitting(true);
    setError(null);
    useGameStore.getState().setSavedNickname(trimmed);

    getSocket().emit(
      'room:create',
      {
        nickname: trimmed,
        avatarColor,
        settings: {
          mode: 'classic',
          rounds,
          drawTimeSeconds,
          maxPlayers,
          difficulty,
          language: wordLanguage,
          maxHints,
        },
      },
      (res) => {
        setSubmitting(false);
        if (!res.ok) {
          setError(res.message);
          return;
        }
        useGameStore.getState().setSession(res.playerId, res.sessionToken, res.state);
        router.push(`/room/${res.roomCode}`);
      },
    );
  };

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
        <form
          onSubmit={handleSubmit}
          className="w-full max-w-xl rounded-[20px] bg-white p-6 sm:p-8 border border-[#EAE3D9] space-y-5"
        >
          <h1 className="font-display text-2xl sm:text-3xl font-black text-[#28243E]">
            {t.createRoom}
          </h1>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#716C7D] mb-1.5">
              {t.nickname}
            </label>
            <input
              type="text"
              value={nickname}
              maxLength={20}
              onChange={(e) => setNickname(e.target.value)}
              placeholder={t.nicknamePlaceholder}
              className="w-full rounded-[14px] bg-[#FFF8EE] border border-[#EAE3D9] px-4 py-3 text-base font-semibold focus:outline-none focus:border-[#FF6B6B]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#716C7D] mb-2">
              {t.avatarColor}
            </label>
            <div className="flex flex-wrap gap-2.5">
              {AVATAR_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setAvatarColor(c)}
                  className={`w-9 h-9 rounded-full transition cursor-pointer ${
                    avatarColor === c ? 'ring-2 ring-offset-2 ring-[#28243E] scale-110' : ''
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
            <div>
              <label className="block text-xs font-bold text-[#716C7D] mb-1">{t.rounds}</label>
              <select
                value={rounds}
                onChange={(e) => setRounds(Number(e.target.value))}
                className="w-full rounded-[12px] bg-[#FFF8EE] border border-[#EAE3D9] px-3 py-2.5 font-bold tabular-nums"
              >
                {[3, 4, 5, 6, 7, 8, 9, 10].map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#716C7D] mb-1">{t.drawTime}</label>
              <select
                value={drawTimeSeconds}
                onChange={(e) => setDrawTimeSeconds(Number(e.target.value))}
                className="w-full rounded-[12px] bg-[#FFF8EE] border border-[#EAE3D9] px-3 py-2.5 font-bold tabular-nums"
              >
                {[45, 60, 75, 90].map((s) => (
                  <option key={s} value={s}>
                    {s}s
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#716C7D] mb-1">{t.maxPlayers}</label>
              <select
                value={maxPlayers}
                onChange={(e) => setMaxPlayers(Number(e.target.value))}
                className="w-full rounded-[12px] bg-[#FFF8EE] border border-[#EAE3D9] px-3 py-2.5 font-bold tabular-nums"
              >
                {[3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#716C7D] mb-1">{t.difficulty}</label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as Difficulty)}
                className="w-full rounded-[12px] bg-[#FFF8EE] border border-[#EAE3D9] px-3 py-2.5 font-bold"
              >
                <option value="mixed">{t.mixed}</option>
                <option value="easy">{t.easy}</option>
                <option value="medium">{t.medium}</option>
                <option value="hard">{t.hard}</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#716C7D] mb-1">
                {t.wordLanguage}
              </label>
              <select
                value={wordLanguage}
                onChange={(e) => setWordLanguage(e.target.value as Language)}
                className="w-full rounded-[12px] bg-[#FFF8EE] border border-[#EAE3D9] px-3 py-2.5 font-bold"
              >
                <option value="mn">Монгол</option>
                <option value="en">English</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#716C7D] mb-1">{t.hints}</label>
              <select
                value={maxHints}
                onChange={(e) => setMaxHints(Number(e.target.value))}
                className="w-full rounded-[12px] bg-[#FFF8EE] border border-[#EAE3D9] px-3 py-2.5 font-bold tabular-nums"
              >
                <option value={0}>0</option>
                <option value={1}>1</option>
                <option value={2}>2</option>
              </select>
            </div>
          </div>

          {error && (
            <p className="rounded-xl bg-[#FF6B6B]/10 px-4 py-2.5 text-sm font-bold text-[#FF6B6B]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 rounded-[14px] bg-[#FF6B6B] py-4 font-display text-lg font-extrabold text-white hover:opacity-95 disabled:opacity-50 transition cursor-pointer"
          >
            <Pencil className="w-5 h-5" />
            {t.createRoom}
          </button>
        </form>
      </main>
    </div>
  );
}
