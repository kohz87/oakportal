import { Prisma } from "@/generated/prisma/client";

// One condition per tag: an include tag must be on the response, an exclude tag must not be. Case-insensitive. Metadata without a
// responseTags list never matches (the CASE stops the array function running on anything else). Every value is a bound parameter.
export function tagFilterSql(include: readonly string[], exclude: readonly string[]): Prisma.Sql[] {
  const match = (tag: string): Prisma.Sql => Prisma.sql`(CASE
    WHEN jsonb_typeof(s."metadata"->'responseTags') = 'array' THEN EXISTS (
      SELECT 1 FROM jsonb_array_elements_text(s."metadata"->'responseTags') t WHERE lower(t) = lower(${tag}))
    ELSE false END)`;
  return [...include.map((tag) => match(tag)), ...exclude.map((tag) => Prisma.sql`NOT ${match(tag)}`)];
}
