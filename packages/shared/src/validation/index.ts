import { z } from 'zod';

export const nicknameSchema = z
  .string()
  .trim()
  .min(2, 'Nickname must be at least 2 characters')
  .max(20, 'Nickname must be at most 20 characters');

export const roomCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9]{6}$/, 'Room code must be 6 alphanumeric characters');

export const roomSettingsSchema = z.object({
  mode: z.enum(['classic', 'telephone']).default('classic'),
  maxPlayers: z.number().int().min(3).max(10).default(5),
  rounds: z.number().int().min(3).max(10).default(5),
  drawTimeSeconds: z.number().int().min(45).max(90).default(60),
  difficulty: z.enum(['easy', 'medium', 'hard', 'mixed']).default('mixed'),
  language: z.enum(['mn', 'en']).default('mn'),
  maxHints: z.number().int().min(0).max(2).default(1),
});

export const roomCreatePayloadSchema = z.object({
  nickname: nicknameSchema,
  avatarColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  settings: roomSettingsSchema.partial().optional(),
});

export const roomJoinPayloadSchema = z.object({
  roomCode: roomCodeSchema,
  nickname: nicknameSchema,
  avatarColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
});

export const playerReadyPayloadSchema = z.object({
  ready: z.boolean(),
});

export const roomSettingsUpdatePayloadSchema = z.object({
  settings: roomSettingsSchema.partial(),
});

export const wordSelectPayloadSchema = z.object({
  wordId: z.string().min(1).max(64),
});

export const drawPointSchema = z.object({
  x: z.number().min(0).max(1),
  y: z.number().min(0).max(1),
});

export const drawStrokeSchema = z.object({
  id: z.string().min(1).max(64),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  width: z.number().min(1).max(60),
  points: z.array(drawPointSchema).min(1).max(2000),
  isEraser: z.boolean().optional(),
});

export const drawingStrokePayloadSchema = z.object({
  roundId: z.string().min(1).max(64),
  stroke: drawStrokeSchema,
});

export const roundActionPayloadSchema = z.object({
  roundId: z.string().min(1).max(64),
});

export const guessSubmitPayloadSchema = z.object({
  roundId: z.string().min(1).max(64),
  text: z.string().trim().min(1).max(80),
});

export const playerReconnectPayloadSchema = z.object({
  roomCode: roomCodeSchema,
  sessionToken: z.string().min(10).max(128),
});
