// "1 deadline" or "3 deadlines".
export function countPhrase(count: number, noun: string): string {
  return count + " " + noun + (count === 1 ? "" : "s");
}
