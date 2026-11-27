import { z } from "zod";
import type { PrismaClient } from "@/generated/prisma/client";
import type { PurgeFk } from "./purge-types";

const rowSchema = z.object({
  fk: z.object({
    table: z.string(),
    refTable: z.string(),
    onDelete: z.string(),
    columns: z.array(z.object({ name: z.string(), notNull: z.boolean() })).min(1),
    refColumns: z.array(z.string()).min(1),
  }),
});

// Every foreign key in the public schema. The database is the migrated Prisma schema, and (unlike the generated client,
// which carries no relation columns) it names the columns, the delete rule and whether each column may be empty.
export async function readPurgeForeignKeys(db: PrismaClient): Promise<PurgeFk[]> {
  const rows = await db.$queryRaw<unknown[]>`
    SELECT json_build_object(
      'table', cl.relname::text,
      'refTable', rl.relname::text,
      'onDelete', c.confdeltype::text,
      'columns', (SELECT json_agg(json_build_object('name', a.attname::text, 'notNull', a.attnotnull) ORDER BY k.o)
                  FROM unnest(c.conkey) WITH ORDINALITY k(n, o) JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = k.n),
      'refColumns', (SELECT json_agg(a.attname::text ORDER BY k.o)
                  FROM unnest(c.confkey) WITH ORDINALITY k(n, o) JOIN pg_attribute a ON a.attrelid = c.confrelid AND a.attnum = k.n)
    ) AS fk
    FROM pg_constraint c
    JOIN pg_class cl ON cl.oid = c.conrelid
    JOIN pg_class rl ON rl.oid = c.confrelid
    WHERE c.contype = 'f' AND c.connamespace = 'public'::regnamespace`;
  return rows.map((row) => rowSchema.parse(row).fk);
}
