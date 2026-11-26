// Whether two email addresses are the same address (case and surrounding spaces do not matter).
export function sameEmail(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}
