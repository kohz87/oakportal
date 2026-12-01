import type { Prisma } from "@/generated/prisma/client";

type Sort = { key: string; dir: "asc" | "desc" };

// The database order for a sort on a real column: due date, period and the filing (rule code). It returns undefined for a column
// that is a name or a derived value (company, status), which sort in memory instead. Ties fall back to due date, then id, so pages stay stable.
export function deadlineDbOrder(sort: Sort): Prisma.DeadlineOccurrenceOrderByWithRelationInput[] | undefined {
  const dir = sort.dir;
  const tail: Prisma.DeadlineOccurrenceOrderByWithRelationInput[] = [{ operativeDueDate: "asc" }, { id: "asc" }];
  if (sort.key === "due") return [{ operativeDueDate: dir }, { id: "asc" }];
  if (sort.key === "period") return [{ cycle: { periodKey: dir } }, ...tail];
  if (sort.key === "deadline") return [{ cycle: { rule: { code: dir } } }, ...tail];
  return undefined;
}
