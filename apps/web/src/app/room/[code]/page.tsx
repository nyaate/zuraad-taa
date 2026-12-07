'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Home, Volume2, VolumeX } from 'lucide-react';
import { LanguageToggle } from '@/components/LanguageToggle';
import { ZurtaLogo } from '@/components/ZurtaLogo';
import { GameView } from '@/features/game/GameView';
import { LobbyView } from '@/features/lobby/LobbyView';
import { ResultsView } from '@/features/results/ResultsView';
import { getSocket, useSocketInit } from '@/hooks/useSocket';
import { UI_TEXT } from '@/lib/i18n';
import { useGameStore } from '@/stores/useGameStore';

export default function RoomPage() {
  useSocketInit();
  const params = useParams<{ code: string }>();
  const router = useRouter();
  const roomCode = (params.code ?? '').toUpperCase();

  const language = useGameStore((s) => s.language);
  const soundEnabled = useGameStore((s) => s.soundEnabled);
  const setSoundEnabled = useGameStore((s) => s.setSoundEnabled);
  const roomState = useGameStore((s) => s.roomState);
  const playerId = useGameStore((s) => s.playerId);
  const connected = useGameStore((s) => s.connected);
  const t = UI_TEXT[language];

  const [reconnecting, setReconnecting] = useState(false);

  useEffect(() => {
    if (!roomCode) return;
    if (roomState?.roomCode === roomCode && playerId) return;

    const stored = localStorage.getItem(`zurta_session_${roomCode}`);
    if (!stored) {
      router.replace(`/join?code=${roomCode}`);
      return;
    }

    try {
      const parsed = JSON.parse(stored) as { playerId: string; sessionToken: string };
      setReconnecting(true);
      getSocket().emit(
        'player:reconnect',
        { roomCode, sessionToken: parsed.sessionToken },
        (res) => {
          setReconnecting(false);
          if (!res.ok) {
            localStorage.removeItem(`zurta_session_${roomCode}`);
            router.replace(`/join?code=${roomCode}`);
            return;
          }
          useGameStore.getState().setSession(res.playerId, res.sessionToken, res.state);
        },
      );
    } catch {
      router.replace(`/join?code=${roomCode}`);
    }
  }, [roomCode, roomState?.roomCode, playerId, router]);

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-[#EAE3D9] bg-white/80 backdrop-blur-xs">
        <div className="mx-auto max-w-6xl px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link href="/" aria-label={t.backHome}>
              <ZurtaLogo size="sm" />
            </Link>
            {!connected && (
              <span className="rounded-full bg-[#FF6B6B]/15 text-[#FF6B6B] px-3 py-1 text-xs font-bold">
                {t.disconnected}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSoundEnabled(!soundEnabled)}
              aria-label={t.soundEffects}
              className="p-2 rounded-full bg-white border border-[#EAE3D9] text-[#716C7D] hover:text-[#28243E] cursor-pointer"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
            <LanguageToggle />
            <Link
              href="/"
              title={t.backHome}
              className="p-2 rounded-full bg-white border border-[#EAE3D9] text-[#716C7D] hover:text-[#28243E]"
            >
              <Home className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {reconnecting || !roomState || !playerId ? (
          <div className="flex items-center justify-center py-24 px-4">
            <div className="rounded-[20px] bg-white px-8 py-6 border border-[#EAE3D9] text-center">
              <p className="font-display text-lg font-extrabold text-[#28243E]">
                {t.reconnecting}
              </p>
            </div>
          </div>
        ) : roomState.phase === 'LOBBY' || roomState.phase === 'WAITING' ? (
          <LobbyView room={roomState} playerId={playerId} />
        ) : roomState.phase === 'RESULTS' ? (
          <ResultsView room={roomState} playerId={playerId} />
        ) : (
          <GameView room={roomState} playerId={playerId} />
        )}
      </main>
    </div>
  );
}
