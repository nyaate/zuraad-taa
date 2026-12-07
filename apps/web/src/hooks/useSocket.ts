'use client';

import { useEffect } from 'react';
import { io, type Socket } from 'socket.io-client';
import type { ClientToServerEvents, Language, ServerToClientEvents } from '@zurta/shared';
import { playTone } from '@/lib/sound';
import { useGameStore } from '@/stores/useGameStore';

const SOCKET_URL =
  process.env.NEXT_PUBLIC_SOCKET_URL ??
  (typeof window !== 'undefined'
    ? `${window.location.protocol}//${window.location.hostname}:4000`
    : 'http://localhost:4000');

let sharedSocket: Socket<ServerToClientEvents, ClientToServerEvents> | null = null;
let listenersBound = false;

export function getSocket(): Socket<ServerToClientEvents, ClientToServerEvents> {
  if (!sharedSocket) {
    sharedSocket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      autoConnect: true,
    });
  }
  return sharedSocket;
}

export function useSocketInit() {
  useEffect(() => {
    const savedLang = localStorage.getItem('zurta_lang');
    if (savedLang === 'mn' || savedLang === 'en') {
      useGameStore.getState().setLanguage(savedLang as Language);
    }
    const savedSound = localStorage.getItem('zurta_sound');
    if (savedSound === 'false') {
      useGameStore.getState().setSoundEnabled(false);
    }
    const savedNickname = localStorage.getItem('zurta_nickname');
    if (savedNickname) {
      useGameStore.getState().setSavedNickname(savedNickname);
    }

    const socket = getSocket();
    useGameStore.getState().setConnected(socket.connected);

    if (listenersBound) return;
    listenersBound = true;

    socket.on('connect', () => {
      useGameStore.getState().setConnected(true);
    });

    socket.on('disconnect', () => {
      useGameStore.getState().setConnected(false);
    });

    socket.on('room:state', (state) => {
      useGameStore.getState().setRoomState(state);
    });

    socket.on('round:start', (payload) => {
      const store = useGameStore.getState();
      store.setTimer(payload.timer);
      if (payload.wordChoices) {
        store.setWordChoices(payload.wordChoices);
      }
      playTone('start', store.soundEnabled);
    });

    socket.on('drawing:update', (payload) => {
      const store = useGameStore.getState();
      if (payload.action === 'stroke' && payload.stroke) {
        store.appendStroke(payload.stroke);
      } else if (payload.strokes) {
        store.setStrokes(payload.strokes);
      }
    });

    socket.on('guess:result', (payload) => {
      const store = useGameStore.getState();
      store.appendGuess(payload.message);
      if (payload.message.correct) {
        playTone('correct', store.soundEnabled);
      }
    });

    socket.on('timer:update', (timer) => {
      useGameStore.getState().setTimer(timer);
    });

    socket.on('hint:update', (hints) => {
      useGameStore.getState().setHints(hints);
    });

    socket.on('round:reveal', () => {
      const store = useGameStore.getState();
      playTone('reveal', store.soundEnabled);
    });
  }, []);

  return getSocket;
}
