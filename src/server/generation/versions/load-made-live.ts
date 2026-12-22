import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { DocumentVersionReason } from "@/lib/live-doc/document-version-reason";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { readStoredLive } from "../live/read-stored-live";

const MADE: DocumentVersionReason[] = ["made", "remade"];

// A live document as it was made from its template, for telling what somebody wrote in it since; null when that version is not there.
export async function loadMadeLive(ctx: Ctx, documentId: string): Promise<LiveDocument | null> {
  const row = await getScopedDb(ctx).generatedDocumentVersion.findFirst({ where: { documentId, reason: { in: MADE } }, orderBy: { number: "desc" }, select: { contentJson: true, liveState: true } });
  return row && readStoredLive(row);
}
