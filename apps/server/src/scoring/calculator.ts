import { computeDrawerScore, computeGuesserScore } from '@zurta/shared';

export function calculateGuesserPoints(startedAt: number, now: number): number {
  const elapsedSeconds = Math.max(0, (now - startedAt) / 1000);
  return computeGuesserScore(elapsedSeconds);
}

export function calculateDrawerPoints(params: {
  correctGuessersCount: number;
  totalGuessersCount: number;
  hintsRevealed: number;
}): number {
  return computeDrawerScore(params);
}
