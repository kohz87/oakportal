// @pdf-lib/fontkit's Indic shaper (used for Tamil) was compiled with Babel and expects a global regeneratorRuntime that
// nothing provides here. This is the smallest version that supports what that one generator uses: yield and finish.
interface Ctx {
  prev: number;
  next: number;
  done: boolean;
  stop(): undefined;
}

interface Shim {
  mark<F>(fn: F): F;
  wrap(inner: (ctx: Ctx) => unknown): { next(): IteratorResult<unknown> };
}

const holder = globalThis as unknown as { regeneratorRuntime?: Shim };

export function installRegeneratorShim(): void {
  if (holder.regeneratorRuntime) return;
  holder.regeneratorRuntime = {
    mark: (fn) => fn,
    wrap(inner) {
      const ctx: Ctx = {
        prev: 0,
        next: 0,
        done: false,
        stop() {
          this.done = true;
          return undefined;
        },
      };
      return {
        next() {
          if (ctx.done) return { done: true, value: undefined };
          const value = inner(ctx);
          return ctx.done ? { done: true, value: undefined } : { done: false, value };
        },
      };
    },
  };
}
