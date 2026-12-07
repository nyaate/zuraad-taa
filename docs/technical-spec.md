# ZURTA — MVP Technical Specification

## Stack
- **Frontend:** Next.js, React, TypeScript, Tailwind CSS, Zustand, HTML5 Canvas, Socket.IO Client
- **Backend:** Node.js, TypeScript, Fastify, Socket.IO, Zod, `pg` (PostgreSQL)
- **Database:** PostgreSQL (`rooms`, `players`, `games`, `rounds`, `words`, `guesses`, `drawings`, `results`)

## Authoritative Game Server Principles
1. Server assigns who draws and selects candidate words.
2. Secret words are never broadcast to guessers before `REVEAL`.
3. Server owns the round `startedAt` / `endsAt` timestamps and ends rounds automatically.
4. Server validates all answers (case/whitespace/MN-EN alias normalized) and computes scores.
5. Only the active drawer can emit `drawing:stroke` or `drawing:clear` / `drawing:undo` / `hint:reveal`.
6. Session tokens enable seamless reconnection (`player:reconnect`) and automatic host migration on disconnect.
