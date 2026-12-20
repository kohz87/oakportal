import { DROPPED_ID_MASK } from "@/server/forms/repeat/dropped-id-mask";

// The questions among the given ones whose saved ID numbers were dropped for an out-of-date page (their slots hold the dropped marker).
export function droppedIdKeys(answers: Readonly<Record<string, unknown>>, keys: Iterable<string>): Set<string> {
  const found = new Set<string>();
  for (const key of keys) {
    const held = answers[key];
    if (Array.isArray(held) && held.some((slot) => !!slot && typeof slot === "object" && (slot as { masked?: unknown }).masked === DROPPED_ID_MASK)) found.add(key);
  }
  return found;
}
