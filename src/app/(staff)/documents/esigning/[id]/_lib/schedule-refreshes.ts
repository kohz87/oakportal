// Calls refresh once after each delay, one delay after the last call. onStop runs once, after the last delay; cancelling
// does not call it (React cancels and restarts an effect on mount in development). The returned function cancels whatever
// is still waiting.
export function scheduleRefreshes(refresh: () => void, delaysMs: readonly number[], onStop?: () => void): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let index = 0;
  const step = () => {
    if (index >= delaysMs.length) {
      onStop?.();
      return;
    }
    const delay = delaysMs[index++]!;
    timer = setTimeout(() => {
      refresh();
      step();
    }, delay);
  };
  step();
  return () => clearTimeout(timer);
}
