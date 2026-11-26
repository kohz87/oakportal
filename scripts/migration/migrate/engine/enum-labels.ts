import type { PrismaClient } from "@/generated/prisma/client";

// Labels of a Postgres enum type, cached for the run. Used to keep only values the target enum has.
export async function enumLabels(db: PrismaClient, typeName: string, cache: Map<string, Set<string>>): Promise<Set<string>> {
  const cached = cache.get(typeName);
  if (cached) return cached;
  const rows = await db.$queryRaw<{ label: string }[]>`
    SELECT e.enumlabel AS label
    FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid
    WHERE t.typname = ${typeName}`;
  const labels = new Set(rows.map((r) => r.label));
  cache.set(typeName, labels);
  return labels;
}
