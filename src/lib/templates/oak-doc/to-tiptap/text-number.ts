// A whole number from 1 to 2^31 for a text, always the same for the same one, also in another file. Two texts with one number are possible but hardly ever happen.
export function textNumber(text: string): number {
  let sum = 0x811c9dc5;
  for (const letter of text) sum = Math.imul(sum ^ letter.codePointAt(0)!, 0x01000193);
  return ((sum >>> 0) % 2 ** 31) + 1;
}
