import type { Prisma } from "@/generated/prisma/client";
import { escapeLike } from "@/lib/db/escape-like";

// The search of the ACRA page and its CSV: an entity name that contains the text (any case) or a UEN that starts with it. No text matches everything.
export function buildAcraWhere(query: string): Prisma.AcraEntityWhereInput {
  if (!query) return {};
  return { OR: [{ entityName: { contains: escapeLike(query), mode: "insensitive" } }, { uen: { startsWith: escapeLike(query.toUpperCase()) } }] };
}
