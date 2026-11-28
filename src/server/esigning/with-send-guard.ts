import { ConflictError } from "@/lib/errors";

const running = new Set<string>();

// Mail is sent outside the database transaction, so the transaction's lock can no longer stop two clicks from sending at
// once. This guard does: while one send for a key (an envelope or a signer) is running, a second one is refused.
export async function withSendGuard<T>(key: string, run: () => Promise<T>): Promise<T> {
  if (running.has(key)) throw new ConflictError("A send for this is already running. Wait a moment and look at the envelope again.");
  running.add(key);
  try {
    return await run();
  } finally {
    running.delete(key);
  }
}
