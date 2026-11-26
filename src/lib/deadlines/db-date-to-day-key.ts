// The "YYYY-MM-DD" day of a @db.Date value, read from its UTC parts (Prisma returns UTC midnight).
export function dbDateToDayKey(d: Date): string {
  return d.toISOString().slice(0, 10);
}
