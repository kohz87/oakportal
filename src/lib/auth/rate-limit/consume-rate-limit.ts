import { takeRateSlot } from "./take-rate-slot";

// Takes one slot of a per-key allowance, atomically. False (and nothing recorded) when the window is already full.
export async function consumeRateLimit(key: string, limit: number, windowMs: number): Promise<boolean> {
  return (await takeRateSlot(key, limit, windowMs)) !== null;
}
