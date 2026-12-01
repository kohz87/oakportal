const MAX_AT_ONCE = 2;
let running = 0;
const waiting: Array<() => void> = [];

// Runs one LibreOffice job when a place is free: at most two at once, the rest wait their turn in order. A finished job (or one that
// failed) hands its place straight to the next in line, so a job arriving at that moment cannot slip in as a third.
export async function limitSofficeRuns<T>(job: () => Promise<T>): Promise<T> {
  if (running >= MAX_AT_ONCE) await new Promise<void>((resolve) => waiting.push(resolve));
  else running += 1;
  try {
    return await job();
  } finally {
    const next = waiting.shift();
    if (next) next();
    else running -= 1;
  }
}
