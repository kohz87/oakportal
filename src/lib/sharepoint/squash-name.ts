// A name for comparing only: lower case, letters and digits, single spaces ("Kopi Lane (old)" and "kopi lane old" match).
export function squashName(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}
