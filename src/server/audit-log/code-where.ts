import type { Prisma } from "@/generated/prisma/client";
import { escapeLike } from "@/lib/db/escape-like";

// The entries whose stored area or action holds what was typed. A section is stored under its older name (shown-code.ts), so "section" finds that too.
export function codeWhere(field: "resource" | "action", typed: string): Prisma.AuditLogWhereInput {
  const holds = (code: string): Prisma.AuditLogWhereInput => ({ [field]: { contains: escapeLike(code), mode: "insensitive" } });
  const stored = typed.replace(/section/gi, "partial");
  return stored === typed ? holds(typed) : { OR: [holds(typed), holds(stored)] };
}
