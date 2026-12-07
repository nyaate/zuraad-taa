'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, Users } from 'lucide-react';
import { AVATAR_COLORS } from '@zurta/shared';
import { LanguageToggle } from '@/components/LanguageToggle';
import { ZurtaLogo } from '@/components/ZurtaLogo';
import { getSocket, useSocketInit } from '@/hooks/useSocket';
import { UI_TEXT } from '@/lib/i18n';
import { useGameStore } from '@/stores/useGameStore';

function JoinRoomForm() {
  useSocketInit();
  const router = useRouter();
  const searchParams = useSearchParams();
  const language = useGameStore((s) => s.language);
  const savedNickname = useGameStore((s) => s.savedNickname);
  const t = UI_TEXT[language];

  const [roomCode, setRoomCode] = useState(searchParams.get('code')?.toUpperCase() ?? '');
  const [nickname, setNickname] = useState('');
  const [avatarColor, setAvatarColor] = useState<string>(AVATAR_COLORS[3]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (savedNickname && !nickname) {
      setNickname(savedNickname);
    }
  }, [savedNickname, nickname]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedCode = roomCode.trim().toUpperCase();
    const cleanedName = nickname.trim();

    if (!/^[A-Z0-9]{6}$/.test(cleanedCode)) {
      setError(
        language === 'mn'
          ? 'Өрөөний код 6 оронтой үсэг/тоо байх ёстой'
          : 'Room code must be 6 letters/numbers',
      );
      return;
    }
    if (cleanedName.length < 2) {
      setError(
        language === 'mn'
          ? 'Нэр дор хаяж 2 тэмдэгт байх ёстой'
          : 'Nickname must be at least 2 characters',
      );
      return;
    }

    setSubmitting(true);
    setError(null);
    useGameStore.getState().setSavedNickname(cleanedName);

    getSocket().emit(
      'room:join',
      {
        roomCode: cleanedCode,
        nickname: cleanedName,
        avatarColor,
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
    <form
      onSubmit={handleSubmit}
      className="w-full max-w-md rounded-[20px] bg-white p-6 sm:p-8 border border-[#EAE3D9] space-y-5"
    >
      <h1 className="font-display text-2xl sm:text-3xl font-black text-[#28243E]">
        {t.joinRoom}
      </h1>

      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-[#716C7D] mb-1.5">
          {t.roomCode}
        </label>
        <input
          type="text"
          value={roomCode}
          maxLength={6}
          onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
          placeholder={t.roomCodePlaceholder}
          className="w-full rounded-[14px] bg-[#FFF8EE] border border-[#EAE3D9] px-4 py-3 font-display text-2xl font-black tracking-widest uppercase tabular-nums focus:outline-none focus:border-[#5B8CFF]"
        />
      </div>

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
          className="w-full rounded-[14px] bg-[#FFF8EE] border border-[#EAE3D9] px-4 py-3 text-base font-semibold focus:outline-none focus:border-[#5B8CFF]"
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

      {error && (
        <p className="rounded-xl bg-[#FF6B6B]/10 px-4 py-2.5 text-sm font-bold text-[#FF6B6B]">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="w-full inline-flex items-center justify-center gap-2 rounded-[14px] bg-[#5B8CFF] py-4 font-display text-lg font-extrabold text-white hover:opacity-95 disabled:opacity-50 transition cursor-pointer"
      >
        <Users className="w-5 h-5" />
        {t.joinRoom}
      </button>
    </form>
  );
}

export default function JoinRoomPage() {
  const language = useGameStore((s) => s.language);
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
        <Suspense fallback={null}>
          <JoinRoomForm />
        </Suspense>
      </main>
    </div>
  );
}
