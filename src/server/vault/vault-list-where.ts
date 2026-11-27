import type { DocumentCategory, Prisma } from "@/generated/prisma/client";
import { searchableTerm } from "./searchable-term";
import { QUEUE_STATUS_GROUPS, type StatusFilterKey } from "./vault-status-groups";
import { escapeLike } from "@/lib/db/escape-like";

export interface VaultListFilters {
  status: StatusFilterKey;
  category?: DocumentCategory | null;
  companyId?: string | null;
  tagId?: string | null;
  q?: string;
  folderMatch?: { category: DocumentCategory | null; documentType: string }[];
}

// The Prisma where for the vault list. Only the latest version of each document is listed, and deleted ones are
// left out. Search matches the file name or the text of any page (a relation filter, so no second query).
export function buildVaultWhere(filters: VaultListFilters): Prisma.DocumentWhereInput {
  const clauses: Prisma.DocumentWhereInput[] = [];
  if (filters.status === "duplicates") {
    clauses.push({ processingDocument: { is: { duplicateStatus: "SUSPECTED" } } });
  } else if (filters.status === "approved") {
    clauses.push({ financialExtraction: { is: { reviewStatus: "APPROVED" } } });
  } else if (filters.status !== "all") {
    clauses.push({ processingDocument: { is: { pipelineStatus: { in: [...QUEUE_STATUS_GROUPS[filters.status]] } } } });
  }
  if (filters.category) clauses.push({ category: filters.category });
  if (filters.companyId) clauses.push({ companyId: filters.companyId });
  if (filters.folderMatch) {
    clauses.push({ OR: filters.folderMatch.map((match) => ({ category: match.category, documentType: match.documentType })) });
  }
  if (filters.tagId) {
    clauses.push({ processingDocument: { is: { documentTags: { some: { tagId: filters.tagId } } } } });
  }
  const term = filters.q?.trim();
  if (term) {
    // A term that is an ID number matches neither page text nor file names (shown masked), so it cannot confirm a number is on file.
    const safeTerm = searchableTerm(term);
    clauses.push({
      OR:
        safeTerm === null
          ? [{ id: { in: [] } }]
          : [
              { fileName: { contains: escapeLike(safeTerm), mode: "insensitive" } },
              { processingDocument: { is: { pages: { some: { text: { contains: escapeLike(safeTerm), mode: "insensitive" } } } } } },
            ],
    });
  }
  return { deletedAt: null, isLatest: true, AND: clauses };
}
