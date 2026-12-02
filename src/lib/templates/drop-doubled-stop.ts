// A value that ends in a full stop ("Room 4.", "Acme Pte. Ltd.") followed by a sentence's own full stop would print two ("..").
// This drops the value's stop in that case, so the sentence keeps one. Anything else, including an ellipsis ("..."), is left alone.
export function dropDoubledStop(value: string, following: string): string {
  if (!following.startsWith(".")) return value;
  const text = value.trimEnd();
  if (!text.endsWith(".") || text.endsWith("..") || text.length < 2) return value;
  return text.slice(0, -1);
}
