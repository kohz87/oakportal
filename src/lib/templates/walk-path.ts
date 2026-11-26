import { hasOwn } from "./has-own";

// Walks the remaining segments of a path through nested objects; undefined when a segment is missing.
export function walkPath(start: unknown, segments: readonly string[]): unknown {
  let current = start;
  for (const segment of segments) {
    if (typeof current !== "object" || current === null || !hasOwn(current, segment)) return undefined;
    current = (current as Record<string, unknown>)[segment];
  }
  return current;
}
