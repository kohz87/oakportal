import { Prisma } from "@/generated/prisma/client";

// True when the contact a response shows has a name or email matching the pattern. Which contact that is follows resolveResponseLinks:
// the response's own, else the intake item's live contact, else the live contact whose personal link it came through, and never the
// one the person removed. The alias of the response is s.
export function contactSearchSql(pattern: string): Prisma.Sql {
  return Prisma.sql`EXISTS (SELECT 1 FROM "Contact" k WHERE k."workspaceId" = s."workspaceId"
    AND (k."fullName" ILIKE ${pattern} OR EXISTS (SELECT 1 FROM "ContactDetail" d WHERE d."workspaceId" = k."workspaceId" AND d."contactId" = k."id"
      AND d."detailType" = 'EMAIL' AND d."deletedAt" IS NULL AND d."value" ILIKE ${pattern}))
    AND k."id" = COALESCE(s."contactId", NULLIF(COALESCE(
      (SELECT p."contactId" FROM "Proposal" p JOIN "Contact" pc ON pc."workspaceId" = p."workspaceId" AND pc."id" = p."contactId" AND pc."deletedAt" IS NULL
        WHERE p."workspaceId" = s."workspaceId" AND p."sourceKind" = 'FORM' AND p."sourceRef" = s."id" ORDER BY p."createdAt" DESC, p."id" DESC LIMIT 1),
      (SELECT l."contactId" FROM "ContactFormLink" l JOIN "Contact" lc ON lc."workspaceId" = l."workspaceId" AND lc."id" = l."contactId" AND lc."deletedAt" IS NULL
        WHERE l."workspaceId" = s."workspaceId" AND l."submissionId" = s."id" AND l."unlinkedAt" IS NULL ORDER BY l."linkedAt" DESC, l."id" DESC LIMIT 1)
    ), s."metadata"->'removedLinks'->>'contact')))`;
}
