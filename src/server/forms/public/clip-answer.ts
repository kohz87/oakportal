// Trims a typed answer and caps its length.
export function clipAnswer(value: string, max = 5000): string {
  return value.trim().slice(0, max);
}
