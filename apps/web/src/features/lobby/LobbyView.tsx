'use client';

import React, { useState } from 'react';
import {
  Check,
  Copy,
  Crown,
  Play,
  QrCode,
  SlidersHorizontal,
  Users,
  WifiOff,
} from 'lucide-react';
import type { Difficulty, Language, RoomPublicState, RoomSettings } from '@zurta/shared';
import { QRCodeModal } from '@/components/QRCodeModal';
import { getSocket } from '@/hooks/useSocket';
import { UI_TEXT } from '@/lib/i18n';
import { useGameStore } from '@/stores/useGameStore';

interface LobbyViewProps {
  room: RoomPublicState;
  playerId: string;
}

export function LobbyView({ room, playerId }: LobbyViewProps) {
  const language = useGameStore((s) => s.language);
  const t = UI_TEXT[language];
  const [copied, setCopied] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);

  const me = room.players.find((p) => p.id === playerId);
  const isHost = Boolean(me?.isHost);
  const connectedCount = room.players.filter((p) => p.connected).length;
  const canStart = isHost && connectedCount >= 3;

  const copyCode = async () => {
    await navigator.clipboard.writeText(room.roomCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const updateSettings = (patch: Partial<RoomSettings>) => {
    if (!isHost) return;
    getSocket().emit('room:settings', { settings: patch }, (res) => {
      if (!res.ok) setActionError(res.message);
      else setActionError(null);
    });
  };

  const toggleReady = () => {
    if (!me) return;
    getSocket().emit('player:ready', { ready: !me.ready }, (res) => {
      if (!res.ok) setActionError(res.message);
    });
  };

  const startGame = () => {
    setStarting(true);
    setActionError(null);
    getSocket().emit('game:start', {}, (res) => {
      setStarting(false);
      if (!res.ok) {
        setActionError(res.message);
      }
    });
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 space-y-6">
      {/* Room Code Banner */}
      <div className="rounded-[20px] bg-white p-5 sm:p-6 border border-[#EAE3D9] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#716C7D]">
            {t.roomCode}
          </p>
          <div className="flex items-center gap-3 mt-1">
            <span className="font-display text-3xl sm:text-4xl font-black tracking-widest tabular-nums text-[#FF6B6B]">
              {room.roomCode}
            </span>
            <span className="rounded-full bg-[#FFF8EE] border border-[#EAE3D9] px-3 py-1 text-xs font-bold text-[#28243E] tabular-nums">
              {connectedCount} / {room.settings.maxPlayers}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={copyCode}
            className="inline-flex items-center gap-2 rounded-[14px] bg-[#FFF8EE] border border-[#EAE3D9] px-4 py-2.5 text-sm font-bold text-[#28243E] hover:bg-[#EAE3D9]/40 transition cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4 text-[#06D6A0]" /> : <Copy className="w-4 h-4" />}
            {copied ? t.copied : t.copyCode}
          </button>
          <button
            type="button"
            onClick={() => setQrOpen(true)}
            className="inline-flex items-center gap-2 rounded-[14px] bg-[#5B8CFF]/10 text-[#5B8CFF] px-4 py-2.5 text-sm font-bold hover:bg-[#5B8CFF]/20 transition cursor-pointer"
          >
            <QrCode className="w-4 h-4" />
            {t.qrInvite}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Players List */}
        <div className="lg:col-span-7 rounded-[20px] bg-white p-5 sm:p-6 border border-[#EAE3D9]">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-xl font-extrabold flex items-center gap-2">
              <Users className="w-5 h-5 text-[#FF6B6B]" />
              {t.players}
            </h2>
            <span className="text-xs font-semibold text-[#716C7D]">3–10</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {room.players.map((p) => (
              <div
                key={p.id}
                className={`flex items-center justify-between rounded-[14px] p-3 border transition ${
                  p.id === playerId
                    ? 'bg-[#FFF8EE] border-[#FF6B6B]/40'
                    : 'bg-[#FFF8EE]/50 border-[#EAE3D9]'
                } ${!p.connected ? 'opacity-50' : ''}`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-10 h-10 rounded-full flex items-center justify-center font-display font-black text-white shrink-0"
                    style={{ backgroundColor: p.avatarColor }}
                  >
                    {p.nickname.slice(0, 1).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-sm truncate">{p.nickname}</span>
                      {p.isHost && (
                        <span
                          title={t.host}
                          className="inline-flex items-center gap-0.5 rounded-full bg-[#FFD166] px-2 py-0.5 text-[10px] font-extrabold text-[#28243E]"
                        >
                          <Crown className="w-3 h-3" />
                          {t.host}
                        </span>
                      )}
                    </div>
                    {!p.connected && (
                      <span className="inline-flex items-center gap-1 text-[11px] text-[#716C7D]">
                        <WifiOff className="w-3 h-3" /> {t.disconnected}
                      </span>
                    )}
                  </div>
                </div>

                <span
                  className={`rounded-full px-2.5 py-1 text-[11px] font-bold shrink-0 ${
                    p.ready || p.isHost
                      ? 'bg-[#06D6A0]/15 text-[#059669]'
                      : 'bg-[#EAE3D9]/60 text-[#716C7D]'
                  }`}
                >
                  {p.ready || p.isHost ? t.ready : t.notReady}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Settings Panel */}
        <div className="lg:col-span-5 rounded-[20px] bg-white p-5 sm:p-6 border border-[#EAE3D9] flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <h2 className="font-display text-xl font-extrabold flex items-center gap-2">
              <SlidersHorizontal className="w-5 h-5 text-[#A78BFA]" />
              {t.settings}
            </h2>

            <div className="space-y-3 text-sm">
              {/* Mode */}
              <div>
                <label className="block text-xs font-bold text-[#716C7D] mb-1">
                  {t.gameMode}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={!isHost}
                    onClick={() => updateSettings({ mode: 'classic' })}
                    className={`rounded-[12px] p-2.5 text-left border font-bold transition ${
                      room.settings.mode === 'classic'
                        ? 'bg-[#FF6B6B]/10 border-[#FF6B6B] text-[#28243E]'
                        : 'bg-[#FFF8EE] border-[#EAE3D9] text-[#716C7D]'
                    }`}
                  >
                    {t.classicMode}
                  </button>
                  <button
                    type="button"
                    disabled
                    className="rounded-[12px] p-2.5 text-left border bg-[#FFF8EE]/50 border-[#EAE3D9] text-[#716C7D]/60 cursor-not-allowed"
                  >
                    {t.telephoneMode}
                  </button>
                </div>
              </div>

              {/* Rounds & Timer */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#716C7D] mb-1">
                    {t.rounds}
                  </label>
                  <select
                    disabled={!isHost}
                    value={room.settings.rounds}
                    onChange={(e) => updateSettings({ rounds: Number(e.target.value) })}
                    className="w-full rounded-[12px] bg-[#FFF8EE] border border-[#EAE3D9] px-3 py-2 font-bold tabular-nums disabled:opacity-70"
                  >
                    {[3, 4, 5, 6, 7, 8, 9, 10].map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#716C7D] mb-1">
                    {t.drawTime}
                  </label>
                  <select
                    disabled={!isHost}
                    value={room.settings.drawTimeSeconds}
                    onChange={(e) => updateSettings({ drawTimeSeconds: Number(e.target.value) })}
                    className="w-full rounded-[12px] bg-[#FFF8EE] border border-[#EAE3D9] px-3 py-2 font-bold tabular-nums disabled:opacity-70"
                  >
                    {[45, 60, 75, 90].map((sec) => (
                      <option key={sec} value={sec}>
                        {sec}s
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Players & Difficulty */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#716C7D] mb-1">
                    {t.maxPlayers}
                  </label>
                  <select
                    disabled={!isHost}
                    value={room.settings.maxPlayers}
                    onChange={(e) => updateSettings({ maxPlayers: Number(e.target.value) })}
                    className="w-full rounded-[12px] bg-[#FFF8EE] border border-[#EAE3D9] px-3 py-2 font-bold tabular-nums disabled:opacity-70"
                  >
                    {[3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#716C7D] mb-1">
                    {t.difficulty}
                  </label>
                  <select
                    disabled={!isHost}
                    value={room.settings.difficulty}
                    onChange={(e) => updateSettings({ difficulty: e.target.value as Difficulty })}
                    className="w-full rounded-[12px] bg-[#FFF8EE] border border-[#EAE3D9] px-3 py-2 font-bold disabled:opacity-70"
                  >
                    <option value="mixed">{t.mixed}</option>
                    <option value="easy">{t.easy}</option>
                    <option value="medium">{t.medium}</option>
                    <option value="hard">{t.hard}</option>
                  </select>
                </div>
              </div>

              {/* Word language & Hints */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#716C7D] mb-1">
                    {t.wordLanguage}
                  </label>
                  <select
                    disabled={!isHost}
                    value={room.settings.language}
                    onChange={(e) => updateSettings({ language: e.target.value as Language })}
                    className="w-full rounded-[12px] bg-[#FFF8EE] border border-[#EAE3D9] px-3 py-2 font-bold disabled:opacity-70"
                  >
                    <option value="mn">Монгол</option>
                    <option value="en">English</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#716C7D] mb-1">
                    {t.hints}
                  </label>
                  <select
                    disabled={!isHost}
                    value={room.settings.maxHints}
                    onChange={(e) => updateSettings({ maxHints: Number(e.target.value) })}
                    className="w-full rounded-[12px] bg-[#FFF8EE] border border-[#EAE3D9] px-3 py-2 font-bold tabular-nums disabled:opacity-70"
                  >
                    <option value={0}>0</option>
                    <option value={1}>1</option>
                    <option value={2}>2</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-2.5 pt-2 border-t border-[#EAE3D9]">
            {actionError && (
              <p className="text-xs font-bold text-[#FF6B6B] bg-[#FF6B6B]/10 rounded-xl px-3 py-2">
                {actionError}
              </p>
            )}

            {isHost ? (
              <>
                <button
                  type="button"
                  disabled={!canStart || starting}
                  onClick={startGame}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-[14px] bg-[#FF6B6B] py-3.5 font-display text-lg font-extrabold text-white hover:opacity-95 disabled:opacity-45 disabled:cursor-not-allowed transition cursor-pointer"
                >
                  <Play className="w-5 h-5 fill-current" />
                  {t.startGame}
                </button>
                {!canStart && (
                  <p className="text-xs text-center text-[#716C7D] font-medium">
                    {t.needPlayers}
                  </p>
                )}
              </>
            ) : (
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={toggleReady}
                  className={`w-full rounded-[14px] py-3 font-display text-base font-extrabold transition cursor-pointer ${
                    me?.ready
                      ? 'bg-[#06D6A0] text-white'
                      : 'bg-[#28243E] text-white hover:opacity-95'
                  }`}
                >
                  {me?.ready ? t.cancelReady : t.markReady}
                </button>
                <p className="text-xs text-center text-[#716C7D] font-medium">
                  {t.waitingHost}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      <QRCodeModal open={qrOpen} onClose={() => setQrOpen(false)} roomCode={room.roomCode} />
    </div>
  );
}
