// "2026-11" to [2026, 11].
export function splitMonth(monthKey: string): [number, number] {
  return [Number(monthKey.slice(0, 4)), Number(monthKey.slice(5, 7))];
}
