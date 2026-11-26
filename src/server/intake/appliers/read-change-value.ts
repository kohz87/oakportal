// One value from a proposal's stored changes (an object), or undefined when changes is not an object or lacks the key.
export function readChangeValue(changes: unknown, key: string): unknown {
  return changes && typeof changes === "object" && !Array.isArray(changes) ? (changes as Record<string, unknown>)[key] : undefined;
}
