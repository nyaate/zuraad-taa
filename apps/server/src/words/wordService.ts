import type { Difficulty, WordChoicePublic, WordEntry } from '@zurta/shared';

export class WordService {
  constructor(private words: WordEntry[]) {}

  setWords(words: WordEntry[]): void {
    if (words.length > 0) {
      this.words = words;
    }
  }

  pickChoices(difficulty: Difficulty, usedWordIds: Set<string>, count = 3): WordEntry[] {
    let pool = this.words.filter((w) => !usedWordIds.has(w.id));
    if (pool.length < count) {
      pool = [...this.words];
    }

    if (difficulty !== 'mixed') {
      const filtered = pool.filter((w) => w.difficulty === difficulty);
      if (filtered.length >= count) {
        pool = filtered;
      }
    }

    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, count);
  }

  toPublicChoices(entries: WordEntry[]): WordChoicePublic[] {
    return entries.map((w) => ({
      id: w.id,
      mn: w.mn.display,
      en: w.en.display,
      category: w.category,
      difficulty: w.difficulty,
    }));
  }

  getById(id: string): WordEntry | undefined {
    return this.words.find((w) => w.id === id);
  }
}
