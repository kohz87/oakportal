// The display form of a number or code: four dots and its last four characters.
export function maskTail(text: string): string {
  return text.length <= 4 ? "••••" : "••••" + text.slice(-4);
}
