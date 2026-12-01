import type { Prisma } from "@/generated/prisma/client";
import type { AuditSort } from "./audit-sort-keys";

const FIELD: Record<string, "at" | "action" | "summary" | "actorName" | "channel"> = {
  time: "at", when: "at",
  action: "action", actionLabel: "action",
  summary: "summary", what: "summary",
  actor: "actorName", who: "actorName",
  source: "channel", channel: "channel",
};

// The order of an audit list: the chosen column (then newest first for equal values), or newest first when no column is chosen.
export function auditOrderBy(sort: AuditSort | undefined): Prisma.AuditLogOrderByWithRelationInput[] {
  const field = sort ? FIELD[sort.key] : undefined;
  if (!sort || !field) return [{ at: "desc" }, { id: "desc" }];
  const first = { [field]: sort.dir } as Prisma.AuditLogOrderByWithRelationInput;
  return field === "at" ? [first, { id: sort.dir }] : [first, { at: "desc" }, { id: "desc" }];
}
