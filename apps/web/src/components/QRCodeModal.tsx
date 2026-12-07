'use client';

import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Check, Copy, X } from 'lucide-react';
import { UI_TEXT } from '@/lib/i18n';
import { useGameStore } from '@/stores/useGameStore';

interface QRCodeModalProps {
  open: boolean;
  onClose: () => void;
  roomCode: string;
}

export function QRCodeModal({ open, onClose, roomCode }: QRCodeModalProps) {
  const language = useGameStore((s) => s.language);
  const t = UI_TEXT[language];
  const [copied, setCopied] = React.useState(false);

  if (!open) return null;

  const inviteUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/join?code=${roomCode}`
      : `/join?code=${roomCode}`;

  const handleCopy = async () => {
    await navigator.clipboard.writeText(inviteUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#28243E]/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-sm rounded-[20px] bg-white p-6 border border-[#EAE3D9] text-center animate-pop-in">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display text-xl font-extrabold">{t.qrInvite}</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-[#716C7D] hover:bg-[#FFF8EE] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mx-auto inline-flex p-4 rounded-2xl bg-[#FFF8EE] border border-[#EAE3D9]">
          <QRCodeSVG value={inviteUrl} size={180} bgColor="#FFF8EE" fgColor="#28243E" />
        </div>

        <div className="mt-4 font-display text-3xl font-black tracking-widest tabular-nums text-[#FF6B6B]">
          {roomCode}
        </div>

        <button
          type="button"
          onClick={handleCopy}
          className="mt-4 w-full inline-flex items-center justify-center gap-2 rounded-[14px] bg-[#28243E] py-3 font-bold text-white hover:opacity-95 transition cursor-pointer"
        >
          {copied ? <Check className="w-4 h-4 text-[#06D6A0]" /> : <Copy className="w-4 h-4" />}
          {copied ? t.copied : t.copyCode}
        </button>
      </div>
    </div>
  );
}
