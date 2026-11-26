const MONTHS: Record<string, number> = {
  Jan: 1, Feb: 2, Mar: 3, Apr: 4, May: 5, Jun: 6, Jul: 7, Aug: 8, Sep: 9, Oct: 10, Nov: 11, Dec: 12,
};

// "30 Jun" -> day and month of the financial year end.
export function parseFye(text: string): { day: number; month: number } {
  const [day, mon] = text.split(" ");
  const month = MONTHS[mon ?? ""];
  if (!day || !month) throw new Error("Seed bug: bad financial year end " + text);
  return { day: Number(day), month };
}
