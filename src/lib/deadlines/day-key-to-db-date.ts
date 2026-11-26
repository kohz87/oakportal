// A "YYYY-MM-DD" day as the UTC midnight Prisma stores for a @db.Date column. Writing a midnight-SGT instant would be cut to the previous UTC day.
export function dayKeyToDbDate(dayKey: string): Date {
  return new Date(`${dayKey}T00:00:00Z`);
}
