import { isRecord } from "@/lib/db/is-record";

const MAX_DEPTH = 100;
// Half of an emoji, or a zero character: a Postgres JSON column refuses both, so the save would fail with a server error.
const UNSTORABLE = /\p{Surrogate}|\u0000/u;

// Why a value cannot be stored as JSON and read back the same, or null when it can. Walks without recursion, so a deeply nested
// value is refused instead of overflowing the stack.
export function findJsonProblem(root: unknown): string | null {
  const stack: { value: unknown; depth: number }[] = [{ value: root, depth: 0 }];
  for (let next = stack.pop(); next; next = stack.pop()) {
    const { value, depth } = next;
    if (value === null || typeof value === "boolean") continue;
    if (typeof value === "string") {
      if (UNSTORABLE.test(value)) return "The text holds a character that cannot be saved.";
    } else if (typeof value === "number") {
      if (!Number.isFinite(value)) return "A number is not valid.";
    } else if (depth >= MAX_DEPTH) {
      return "The document is nested too deeply.";
    } else if (Array.isArray(value)) {
      for (const item of value) stack.push({ value: item, depth: depth + 1 });
    } else if (isRecord(value) && [Object.prototype, null].includes(Object.getPrototypeOf(value))) {
      for (const [key, item] of Object.entries(value)) {
        if (key === "__proto__" || UNSTORABLE.test(key)) return "A name in the document is not valid.";
        stack.push({ value: item, depth: depth + 1 });
      }
    } else {
      return "The document holds something that is not plain data.";
    }
  }
  return null;
}
