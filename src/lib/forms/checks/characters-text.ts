// A character count as a short phrase: "1 character", "5 characters" (and "0 characters").
export function charactersText(count: number): string {
  return count + (count === 1 ? " character" : " characters");
}
