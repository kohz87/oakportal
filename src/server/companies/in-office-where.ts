import type { Prisma } from "@/generated/prisma/client";
import { sgToday } from "@/lib/deadlines/sg-today";

// The officers in office on a day (today in Singapore unless given), as a query condition: the same rule as isInOffice (src/lib/companies/is-in-office.ts),
// where the words are. Every query for "current" officers uses this and never isCurrent alone: a date in the future does not change that flag when it arrives.
export function inOfficeWhere(day: Date = sgToday()) {
  return {
    AND: [
      { OR: [{ appointmentDate: null }, { appointmentDate: { lte: day } }] },
      { OR: [{ cessationDate: null, isCurrent: true }, { cessationDate: { gt: day } }] },
    ],
  } satisfies Prisma.CompanyOfficerWhereInput;
}
