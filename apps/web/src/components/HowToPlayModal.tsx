'use client';

import React from 'react';
import { Pencil, Sparkles, Trophy, Users, X } from 'lucide-react';
import { useGameStore } from '@/stores/useGameStore';

interface HowToPlayModalProps {
  open: boolean;
  onClose: () => void;
}

export function HowToPlayModal({ open, onClose }: HowToPlayModalProps) {
  const language = useGameStore((s) => s.language);
  if (!open) return null;

  const steps =
    language === 'mn'
      ? [
          {
            icon: Users,
            color: 'bg-[#5B8CFF]/15 text-[#5B8CFF]',
            title: '1. Өрөө үүсгэ эсвэл код хий',
            desc: 'Бүртгэл шаардахгүй. 6 оронтой кодоо найзууддаа илгээж 3–10 хүн нэг өрөөнд орно.',
          },
          {
            icon: Pencil,
            color: 'bg-[#FF6B6B]/15 text-[#FF6B6B]',
            title: '2. Нууц үгийг зур',
            desc: 'Зурах тоглогч 3 үгнээс нэгийг сонгоод 60 секундийн дотор зурна. Бусад нь үгийг харахгүй.',
          },
          {
            icon: Sparkles,
            color: 'bg-[#06D6A0]/15 text-[#06D6A0]',
            title: '3. Хурдан таа',
            desc: 'Монгол болон Англи аль ч хэлээр тааж болно. Хурдан зөв таах тусам илүү их оноо авна!',
          },
          {
            icon: Trophy,
            color: 'bg-[#FFD166]/30 text-[#28243E]',
            title: '4. Ялагчийг тодруул',
            desc: 'Бүх үе дуусахад онооны самбар болон үе бүрийн хөгжилтэй зургуудыг хамтдаа үзнэ.',
          },
        ]
      : [
          {
            icon: Users,
            color: 'bg-[#5B8CFF]/15 text-[#5B8CFF]',
            title: '1. Create or Join a Room',
            desc: 'No account needed. Share the 6-character code to gather 3–10 friends in one room.',
          },
          {
            icon: Pencil,
            color: 'bg-[#FF6B6B]/15 text-[#FF6B6B]',
            title: '2. Draw the Secret Word',
            desc: 'The drawer picks 1 of 3 words and sketches it before the timer runs out.',
          },
          {
            icon: Sparkles,
            color: 'bg-[#06D6A0]/15 text-[#06D6A0]',
            title: '3. Guess Fast',
            desc: 'Type guesses in Mongolian or English! Faster correct guesses earn higher scores.',
          },
          {
            icon: Trophy,
            color: 'bg-[#FFD166]/30 text-[#28243E]',
            title: '4. Laugh at the Recap',
            desc: 'See the final leaderboard and browse every round’s drawings together.',
          },
        ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#28243E]/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-[20px] bg-white p-6 border border-[#EAE3D9] animate-pop-in">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-2xl font-extrabold text-[#28243E]">
            {language === 'mn' ? 'Хэрхэн тоглох вэ?' : 'How to Play ZURTA!'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-[#716C7D] hover:bg-[#FFF8EE] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3">
          {steps.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.title}
                className="flex items-start gap-3.5 rounded-[16px] bg-[#FFF8EE] p-3.5 border border-[#EAE3D9]"
              >
                <div className={`p-2.5 rounded-xl shrink-0 ${step.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-[#28243E]">{step.title}</h3>
                  <p className="text-sm text-[#716C7D] mt-0.5">{step.desc}</p>
                </div>
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full rounded-[14px] bg-[#FF6B6B] py-3 font-display font-extrabold text-white hover:opacity-95 transition cursor-pointer"
        >
          {language === 'mn' ? 'Ойлголоо, тоглоцгооё!' : 'Got it, let’s play!'}
        </button>
      </div>
    </div>
  );
}
