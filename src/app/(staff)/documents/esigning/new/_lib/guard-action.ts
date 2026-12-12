// Runs a wizard action and tells the wizard when it throws (a dropped connection), so it never stays busy without a word.
// Next's own redirects are passed on.
export function guardAction<A extends unknown[], R>(action: (...args: A) => Promise<R>, failed: () => void, fallback: R): (...args: A) => Promise<R> {
  return async (...args: A) => {
    try {
      return await action(...args);
    } catch (error) {
      const digest = (error as { digest?: unknown } | null)?.digest;
      if (typeof digest === "string" && digest.startsWith("NEXT_")) throw error;
      failed();
      return fallback;
    }
  };
}
