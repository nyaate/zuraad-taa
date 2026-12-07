import type { DrawStroke } from '@zurta/shared';

const MAX_STROKES_PER_ROUND = 500;

export class StrokeHistory {
  private strokes: DrawStroke[] = [];

  getAll(): DrawStroke[] {
    return this.strokes;
  }

  push(stroke: DrawStroke): boolean {
    if (this.strokes.length >= MAX_STROKES_PER_ROUND) {
      return false;
    }
    this.strokes.push(stroke);
    return true;
  }

  undo(): DrawStroke | undefined {
    return this.strokes.pop();
  }

  clear(): void {
    this.strokes = [];
  }

  snapshot(): DrawStroke[] {
    return [...this.strokes];
  }
}
