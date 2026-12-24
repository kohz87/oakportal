import type { ScoreWorkState } from "@/lib/score/score-work-state";

const REMEMBER_MS = 30_000;
const MOST = 1_000;

// What Score answered lately, in this process only: an ended job for as long as the process runs, any other answer (none too) for 30
// seconds. Two pages asking at once share one call. At most 1,000 jobs; the oldest goes first. An ask that gives undefined did not reach
// Score (no place came free in time), so nothing of it is remembered, and whoever shared it gets undefined too.
export class ScoreWorkMemory {
  private readonly entries = new Map<string, { until: number; ended: boolean; answer: Promise<ScoreWorkState | null | undefined> }>();

  constructor(
    private readonly now: () => number = Date.now,
    private readonly most: number = MOST,
  ) {}

  get size(): number {
    return this.entries.size;
  }

  /** Whether Score has said that this job ended. */
  hasEnded(key: string): boolean {
    return this.entries.get(key)?.ended === true;
  }

  recall(key: string, ask: () => Promise<ScoreWorkState | null | undefined>): Promise<ScoreWorkState | null | undefined> {
    const known = this.entries.get(key);
    if (known && known.until > this.now()) return known.answer;
    const entry = { until: Infinity, ended: false, answer: Promise.resolve<ScoreWorkState | null | undefined>(undefined) };
    entry.answer = ask()
      .catch(() => null)
      .then((state) => {
        entry.ended = state === "ended";
        if (state === undefined) entry.until = -Infinity;
        else if (state !== "ended") entry.until = this.now() + REMEMBER_MS;
        return state;
      });
    this.entries.delete(key);
    this.entries.set(key, entry);
    for (const oldest of this.entries.keys()) {
      if (this.entries.size <= this.most) break;
      this.entries.delete(oldest);
    }
    return entry.answer;
  }
}

export const scoreWorkMemory = new ScoreWorkMemory();
