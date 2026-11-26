// A calendar day such as "12 Feb 2016" as the UTC midnight Prisma stores in a @db.Date column.
export function seedDay(text: string): Date {
  return new Date(Date.parse(text + " 00:00 GMT+0000"));
}
