import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { requirePermission } from "@/lib/permissions/require-permission";
import type { CompanySource } from "@/lib/templates/company-answers/company-answer-types";
import type { Paper } from "@/lib/templates/margins/paper";
import type { Party } from "@/lib/templates/party/party-types";
import { loadUserNames } from "@/lib/workspace/load-user-names";
import { loadDocumentPaper } from "../load-document-paper";
import { loadLiveDocument } from "../load-live-document";
import { loadCompanyPeople } from "../people/load-company-people";
import { loadLiveLists } from "./load-live-lists";
import { loadLiveSources } from "./load-live-sources";
import { loadMadeLive } from "../versions/load-made-live";
import { signStoredSections } from "./sections/sign-stored-sections";
import type { SignedSection } from "./sections/signed-section";

export type LiveEditorData = { number: number; made: LiveDocument | null; paper: Paper; source: CompanySource | null; lists: Record<string, Party[]>; everyone: Party[] | null; names: Record<string, string>; added: SignedSection[] };

// What the live editor needs beside the document: the number of its newest version, how it was made (to mark what was rewritten since), the page it prints on, what
// its company offers for the person and fee questions and lists for its repeated sections, everybody on its record, the names of the people who set its values, and the sections that were added to it, signed.
export async function loadLiveEditor(ctx: Ctx, input: { documentId: string; companyId: string | null; live: LiveDocument }): Promise<LiveEditorData> {
  await requirePermission(ctx, "generation", "read");
  const { state } = input.live;
  const versions = getScopedDb(ctx).generatedDocumentVersion;
  const by = [ctx.userId, ...Object.values(state.fields).map((field) => field.byId)].filter((id) => id !== null && id !== undefined);
  const [newest, made, paper, source, lists, everyone, names] = await Promise.all([
    versions.findFirst({ where: { documentId: input.documentId }, orderBy: { number: "desc" }, select: { number: true } }),
    loadMadeLive(ctx, input.documentId),
    loadLiveDocument(ctx, input.documentId).then((doc) => loadDocumentPaper(ctx, doc)),
    loadLiveSources(ctx, { companyId: input.companyId, state }),
    loadLiveLists(ctx, { companyId: input.companyId, state }),
    loadCompanyPeople(ctx, input.companyId),
    loadUserNames(ctx, by),
  ]);
  return { number: newest?.number ?? 0, made, paper, source, lists, everyone, names: Object.fromEntries(names), added: signStoredSections(ctx, input.documentId, input.live) };
}
