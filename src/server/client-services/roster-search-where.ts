import type { Prisma } from "@/generated/prisma/client";
import { escapeLike } from "@/lib/db/escape-like";

// The services a search text matches: the service name, the company name or the UEN, ignoring case. Nothing when the text is blank.
export function rosterSearchWhere(q: string | undefined): Prisma.ClientServiceWhereInput {
  const needle = q?.trim();
  if (!needle) return {};
  return {
    OR: [
      { serviceName: { contains: escapeLike(needle), mode: "insensitive" as const } },
      { company: { name: { contains: escapeLike(needle), mode: "insensitive" as const } } },
      { company: { uen: { contains: escapeLike(needle), mode: "insensitive" as const } } },
    ],
  };
}
