import { Prisma } from "@/generated/prisma/client";
import { contactSearchSql } from "./contact-search-sql";

// The search box: a respondent's name or email, the linked company's name, the company name typed on the form, a tag, or the reference.
// The linked company is the one the response shows (loadResponseLinks), and is searched only for someone who may view companies.
// The linked contact's name and emails likewise (the same rule, resolveResponseLinks), only for someone who may view contacts.
// It does not read other answers. % _ and backslash in the text are escaped (LIKE's default escape character is backslash).
export function searchFilterSql(q: string, companyKey: string | null, searchCompanyNames: boolean, searchContacts: boolean): Prisma.Sql | null {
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
    Prisma.sql`upper(right(s."id", 8)) = upper(${text})`,
    tagMatch,
  ];
  if (searchCompanyNames) {
    parts.push(Prisma.sql`EXISTS (SELECT 1 FROM "Company" c WHERE c."workspaceId" = s."workspaceId" AND c."name" ILIKE ${pattern}
      AND c."id" = COALESCE(s."companyId", NULLIF((
        SELECT p."companyId" FROM "Proposal" p WHERE p."workspaceId" = s."workspaceId" AND p."sourceKind" = 'FORM' AND p."sourceRef" = s."id"
          AND p."companyId" IS NOT NULL ORDER BY p."createdAt" DESC, p."id" DESC LIMIT 1), s."metadata"->'removedLinks'->>'company')))`);
  }
  if (searchContacts) parts.push(contactSearchSql(pattern));
  if (companyKey !== null) {
    parts.push(Prisma.sql`(jsonb_typeof(s."answers"->${companyKey}::text) = 'string' AND s."answers"->>${companyKey}::text ILIKE ${pattern})`);
  }
  const combined = parts.reduce((acc, part) => Prisma.sql`${acc} OR ${part}`);
  return Prisma.sql`(${combined})`;
}
