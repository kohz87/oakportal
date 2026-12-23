import type { Ctx } from "@/lib/ctx/types";
import type { DetailChange } from "@/lib/diff/detail-change";
import { diffBlocks } from "@/lib/diff/diff-blocks";
import type { DiffRow } from "@/lib/diff/diff-types";
import { documentVersionSummarySchema } from "@/lib/live-doc/document-version-summary";
import { describeMargins } from "@/lib/templates/margins/describe-margins";
import { changeOf } from "@/lib/templates/versions/change-of";
import { letterChanges } from "@/lib/templates/versions/letter-changes";
import type { PageLetter } from "@/lib/templates/letter/page-letter";
import { isWordDocument } from "../is-word-document";
import { loadLiveDocument } from "../load-live-document";
import { getDocumentVersion } from "./get-document-version";
import { readVersionBlocks } from "./read-version-blocks";
import { versionLetter } from "./version-letter";
import { versionMargins } from "./version-margins";

export interface DocumentComparison {
  // From the older version to the newer, whichever was given first; null when a version's Word file cannot be read.
  rows: DiffRow[] | null;
  changes: DetailChange[];
  // True when either is a Word document: only its words are compared.
  word: boolean;
  // The font and spacing of the newer one, to show its words in; null for the default.
  letter: PageLetter | null;
  // The versions whose words could not be read.
  unreadable: number[];
}

const PAGE_SIZES = { A4: "A4", LETTER: "US Letter" } as const;

// What differs between two versions of a document, for someone who may read it.
export async function compareDocumentVersions(ctx: Ctx, documentId: string, first: number, second: number): Promise<DocumentComparison> {
  const older = await getDocumentVersion(ctx, documentId, Math.min(first, second));
  const newer = first === second ? older : await getDocumentVersion(ctx, documentId, Math.max(first, second));
  const doc = await loadLiveDocument(ctx, documentId);
  const before = await readVersionBlocks(ctx, doc, older);
  const after = newer === older ? before : await readVersionBlocks(ctx, doc, newer);
  const pageSize = (version: typeof older) => {
    const size = documentVersionSummarySchema.safeParse(version.summary).data?.pageSize;
    return size ? PAGE_SIZES[size] : null;
  };
  const word = [older, newer].some((version) => isWordDocument({ ...doc, contentJson: version.contentJson }));
  return {
    rows: before && after ? diffBlocks(before, after) : null,
    // A version without a size of its own followed the template, so there is nothing to compare it with.
    changes: [...(pageSize(older) && pageSize(newer) ? changeOf("Page size", pageSize(older), pageSize(newer)) : []), ...(word ? [] : changeOf("Page margins", describeMargins(versionMargins(older)), describeMargins(versionMargins(newer)))), ...(word ? [] : letterChanges(versionLetter(older), versionLetter(newer)))],
    word,
    letter: word ? null : versionLetter(newer),
    unreadable: [...new Set([...(before ? [] : [older.number]), ...(after ? [] : [newer.number])])],
  };
}
