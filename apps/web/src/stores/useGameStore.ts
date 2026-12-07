'use client';

import { create } from 'zustand';
import type {
  DrawStroke,
  GuessMessage,
  HintInfo,
  Language,
  RoomPublicState,
  RoundTimer,
  WordChoicePublic,
} from '@zurta/shared';

interface GameStoreState {
  language: Language;
  soundEnabled: boolean;
  savedNickname: string;
  playerId: string | null;
  sessionToken: string | null;
  roomState: RoomPublicState | null;
  wordChoices: WordChoicePublic[];
  strokes: DrawStroke[];
  guesses: GuessMessage[];
  timer: RoundTimer | null;
  hints: HintInfo;
  connected: boolean;
  errorMessage: string | null;

  setLanguage: (lang: Language) => void;
  setSoundEnabled: (enabled: boolean) => void;
  setSavedNickname: (nickname: string) => void;
  setSession: (playerId: string, sessionToken: string, state: RoomPublicState) => void;
  setRoomState: (state: RoomPublicState) => void;
  setWordChoices: (choices: WordChoicePublic[]) => void;
  appendStroke: (stroke: DrawStroke) => void;
  setStrokes: (strokes: DrawStroke[]) => void;
  appendGuess: (guess: GuessMessage) => void;
  setTimer: (timer: RoundTimer) => void;
  setHints: (hints: HintInfo) => void;
  setConnected: (connected: boolean) => void;
  setErrorMessage: (msg: string | null) => void;
  resetRoom: () => void;
}

export const useGameStore = create<GameStoreState>((set) => ({
  language: 'mn',
  soundEnabled: true,
  savedNickname: '',
  playerId: null,
  sessionToken: null,
  roomState: null,
  wordChoices: [],
  strokes: [],
  guesses: [],
  timer: null,
  hints: { revealedCount: 0, maxHints: 1 },
  connected: false,
  errorMessage: null,

  setLanguage: (language) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('zurta_lang', language);
    }
    set({ language });
  },

  setSoundEnabled: (soundEnabled) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('zurta_sound', String(soundEnabled));
    }
    set({ soundEnabled });
  },

  setSavedNickname: (savedNickname) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('zurta_nickname', savedNickname);
    }
    set({ savedNickname });
  },

  setSession: (playerId, sessionToken, state) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem(
        `zurta_session_${state.roomCode}`,
        JSON.stringify({ playerId, sessionToken }),
      );
    }
    set({
      playerId,
      sessionToken,
      roomState: state,
      strokes: state.strokes,
      guesses: state.guesses,
      timer: state.timer,
      hints: state.hints,
      wordChoices: state.wordChoicesForDrawer ?? [],
      errorMessage: null,
    });
  },

  setRoomState: (state) =>
    set((prev) => ({
      roomState: state,
      strokes: state.strokes,
      guesses: state.guesses,
      timer: state.timer,
      hints: state.hints,
      wordChoices: state.wordChoicesForDrawer ?? (state.phase === 'WORD_SELECTION' ? prev.wordChoices : []),
    })),

  setWordChoices: (wordChoices) => set({ wordChoices }),

  appendStroke: (stroke) =>
    set((prev) => ({
      strokes: [...prev.strokes, stroke],
    })),

  setStrokes: (strokes) => set({ strokes }),

  appendGuess: (guess) =>
    set((prev) => ({
      guesses: prev.guesses.some((g) => g.id === guess.id)
        ? prev.guesses
        : [...prev.guesses, guess],
    })),

  setTimer: (timer) => set({ timer }),
  setHints: (hints) => set({ hints }),
  setConnected: (connected) => set({ connected }),
  setErrorMessage: (errorMessage) => set({ errorMessage }),

  resetRoom: () =>
    set({
      playerId: null,
      sessionToken: null,
      roomState: null,
      wordChoices: [],
      strokes: [],
      guesses: [],
      timer: null,
      hints: { revealedCount: 0, maxHints: 1 },
      errorMessage: null,
    }),
}));
