import { Prisma } from "@/generated/prisma/client";

// The search box: a respondent's name or email, the linked company's name, the company name typed on the form, a tag, or the reference.
// It does not read other answers. % _ and backslash in the text are escaped (LIKE's default escape character is backslash).
export function searchFilterSql(q: string, companyKey: string | null): Prisma.Sql | null {
  const text = q.trim();
  if (text === "") return null;
  const pattern = "%" + text.replace(/[\\%_]/g, (char) => "\\" + char) + "%";
  const tagMatch = Prisma.sql`(CASE
    WHEN jsonb_typeof(s."metadata"->'responseTags') = 'array' THEN EXISTS (
      SELECT 1 FROM jsonb_array_elements_text(s."metadata"->'responseTags') t WHERE t ILIKE ${pattern})
    ELSE false END)`;
  const parts: Prisma.Sql[] = [
    Prisma.sql`s."respondentName" ILIKE ${pattern}`,
    Prisma.sql`s."respondentEmail" ILIKE ${pattern}`,
    Prisma.sql`EXISTS (SELECT 1 FROM "Company" c WHERE c."workspaceId" = s."workspaceId" AND c."id" = s."companyId" AND c."name" ILIKE ${pattern})`,
    Prisma.sql`upper(right(s."id", 8)) = upper(${text})`,
    tagMatch,
  ];
  if (companyKey !== null) {
    parts.push(Prisma.sql`(jsonb_typeof(s."answers"->${companyKey}::text) = 'string' AND s."answers"->>${companyKey}::text ILIKE ${pattern})`);
  }
  const combined = parts.reduce((acc, part) => Prisma.sql`${acc} OR ${part}`);
  return Prisma.sql`(${combined})`;
}
