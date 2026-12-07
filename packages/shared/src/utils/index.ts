import type { Language, WordEntry } from '../types/index.js';

/**
 * Normalizes a guess or alias for comparison:
 * - trims leading/trailing whitespace
 * - collapses multiple spaces to a single space
 * - lowercases using Unicode rules (preserving Cyrillic Ү, Ө, etc.)
 */
export function normalizeAnswer(input: string): string {
  return input.trim().replace(/\s+/g, ' ').toLowerCase();
}

/**
 * Checks whether a submitted guess matches any display word or alias
 * in either Mongolian or English for the target word entry.
 */
export function isGuessCorrect(guess: string, word: WordEntry): boolean {
  const normalized = normalizeAnswer(guess);
  if (!normalized) return false;

  const candidates = new Set<string>([
    normalizeAnswer(word.mn.display),
    ...word.mn.aliases.map(normalizeAnswer),
    normalizeAnswer(word.en.display),
    ...word.en.aliases.map(normalizeAnswer),
  ]);

  return candidates.has(normalized);
}

/**
 * Computes guesser points based on elapsed seconds since drawing started.
 * Formula from Section 4.1: max(100, 1000 - 15 * t)
 */
export function computeGuesserScore(elapsedSeconds: number): number {
  const clampedSeconds = Math.max(0, Math.floor(elapsedSeconds));
  return Math.max(100, 1000 - 15 * clampedSeconds);
}

/**
 * Computes drawer points for a round:
 * +100 per correct guesser, +200 bonus if every active guesser guessed it,
 * minus 50 per hint revealed (never below 0), capped at 800 per round.
 */
export function computeDrawerScore(params: {
  correctGuessersCount: number;
  totalGuessersCount: number;
  hintsRevealed: number;
}): number {
  const { correctGuessersCount, totalGuessersCount, hintsRevealed } = params;
  if (correctGuessersCount <= 0) return 0;

  let score = correctGuessersCount * 100;
  if (totalGuessersCount > 0 && correctGuessersCount >= totalGuessersCount) {
    score += 200;
  }
  score = Math.max(0, score - hintsRevealed * 50);
  return Math.min(800, score);
}

/**
 * Builds a masked letter hint (e.g. "М _ _ _" or "C _ _") revealing only the first character of each word.
 */
export function buildMaskedWordHint(word: WordEntry, language: Language): string {
  const text = language === 'mn' ? word.mn.display : word.en.display;
  return text
    .split(' ')
    .map((part) => {
      const chars = Array.from(part);
      if (chars.length <= 1) return chars[0] ?? '';
      return `${chars[0]} ${chars.slice(1).map(() => '_').join(' ')}`;
    })
    .join('   ');
}
