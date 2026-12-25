// Characters nobody can see: they print as "?" all the same.
const HIDDEN = /^[\p{Cc}\p{Cf}\uFE00-\uFE0F]$/u;

// The message about an answer that can't be printed, with the characters themselves. The address carries only where they stand, so they are read from the
// answer in this browser. When the answer is not there (or is another one) the message stays as it is.
export function nameUnprintable(message: string, answer: string, at: number[]): string {
  const characters = [...answer.trim().normalize("NFC")];
  const found = [...new Set(at.flatMap((position) => characters[position] ?? []))];
  if (found.length === 0) return message;
  const seen = found.filter((ch) => !HIDDEN.test(ch));
  return seen.length > 0 ? message.replace(/\.$/, "") + " for: " + seen.join(" ") : message + " One of them can't be seen, so clear the box and type it again.";
}
