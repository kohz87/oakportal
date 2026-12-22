import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { DocumentVersionReason } from "@/lib/live-doc/document-version-reason";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { requirePermission } from "@/lib/permissions/require-permission";
import type { CompanySource } from "@/lib/templates/company-answers/company-answer-types";
import type { Party } from "@/lib/templates/party/party-types";
import { loadUserNames } from "@/lib/workspace/load-user-names";
import { loadLiveLists } from "./load-live-lists";
import { loadLiveSources } from "./load-live-sources";
import { readStoredLive } from "./read-stored-live";

const MADE: DocumentVersionReason[] = ["made", "remade"];

export type LiveEditorData = { number: number; made: LiveDocument | null; source: CompanySource | null; lists: Record<string, Party[]>; names: Record<string, string> };

// What the live editor needs beside the document: the number of its newest version, how it was made (to mark what was rewritten since), what
// its company offers for the person and fee questions and lists for its repeated sections, and the names of the people who set its values.
export async function loadLiveEditor(ctx: Ctx, input: { documentId: string; companyId: string | null; live: LiveDocument }): Promise<LiveEditorData> {
  await requirePermission(ctx, "generation", "read");
  const { state } = input.live;
  const versions = getScopedDb(ctx).generatedDocumentVersion;
  const by = [ctx.userId, ...Object.values(state.fields).map((field) => field.byId)].filter((id) => id !== null && id !== undefined);
  const [newest, first, source, lists, names] = await Promise.all([
    versions.findFirst({ where: { documentId: input.documentId }, orderBy: { number: "desc" }, select: { number: true } }),
    versions.findFirst({ where: { documentId: input.documentId, reason: { in: MADE } }, orderBy: { number: "desc" }, select: { contentJson: true, liveState: true } }),
    loadLiveSources(ctx, { companyId: input.companyId, state }),
    loadLiveLists(ctx, { companyId: input.companyId, state }),
    loadUserNames(ctx, by),
  ]);
  return { number: newest?.number ?? 0, made: first && readStoredLive(first), source, lists, names: Object.fromEntries(names) };
}
