// Lets only so many calls run at the same time in this process. Whoever comes when all places are taken waits for one, but not past its time.
export class CallSlots {
  private busy = 0;
  private readonly waiting: (() => void)[] = [];

  constructor(private readonly most: number) {}

  /** True once a place is taken (give it back with release); false when none came free before "until" (milliseconds, as Date.now). */
  async take(until: number): Promise<boolean> {
    if (this.busy < this.most) {
      this.busy += 1;
      return true;
    }
    return new Promise((resolve) => {
      const enter = () => {
        clearTimeout(timer);
        resolve(true);
      };
      const timer = setTimeout(() => {
        this.waiting.splice(this.waiting.indexOf(enter), 1);
        resolve(false);
      }, Math.max(0, until - Date.now()));
      this.waiting.push(enter);
    });
  }

  release(): void {
    const next = this.waiting.shift();
    // The place goes straight to the next one waiting.
    if (next) next();
    else this.busy -= 1;
  }
}

// At most 10 questions to Score about its work at a time, over all pages.
export const scoreWorkSlots = new CallSlots(10);
