// What somebody typed or chose, out of the key of a batch (batch-draft-key.ts): without the step they are at, what they only looked at, and the name the batch gets on its way to the last one.
export function batchWordsKey(key: string): string {
  return JSON.stringify({ ...(JSON.parse(key || "{}") as object), step: undefined, sendKey: undefined, seen: undefined });
}
