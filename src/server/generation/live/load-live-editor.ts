import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { dateInsteadText, type DateInstead } from "@/lib/live-doc/date-instead-text";
import { withEffectiveDate } from "@/lib/live-doc/with-effective-date";
import { requirePermission } from "@/lib/permissions/require-permission";
import { EFFECTIVE_DATE_KEY } from "@/lib/templates/agreement/is-signing-words";
import { sayEffectiveDate } from "@/lib/templates/agreement/say-effective-date";
import type { CompanySource } from "@/lib/templates/company-answers/company-answer-types";
import type { Paper } from "@/lib/templates/margins/paper";
import type { Party } from "@/lib/templates/party/party-types";
import { loadUserNames } from "@/lib/workspace/load-user-names";
import { mayGiveEffectiveDate } from "@/server/agreements/may-give-effective-date";
import { loadEffectiveDates } from "../agreement/load-effective-dates";
import { loadDocumentPaper } from "../load-document-paper";
import { loadLiveDocument } from "../load-live-document";
import { loadCompanyPeople } from "../people/load-company-people";
import { loadLiveLists } from "./load-live-lists";
import { loadLiveSources } from "./load-live-sources";
import { loadMadeLive } from "../versions/load-made-live";
import { signStoredSections } from "./sections/sign-stored-sections";
import type { SignedSection } from "./sections/signed-section";

export type LiveEditorData = { number: number; made: LiveDocument | null; paper: Paper; source: CompanySource | null; lists: Record<string, Party[]>; everyone: Party[] | null; names: Record<string, string>; added: SignedSection[]; agreementDate: { canGive: boolean } | null; dateInstead: DateInstead | null };

// What the live editor needs beside the document: the number of its newest version, how it was made (to mark what was rewritten since), the page it prints on, what
// its company offers for the person and fee questions and lists for its repeated sections, everybody on its record, the names of the people who set its values, and the sections that were added to it, signed.
// agreementDate: set while its agreement names no effective date, and whether this person can put one there. dateInstead: what Save puts in the place of a blank one, once the agreement gives a day.
export async function loadLiveEditor(ctx: Ctx, input: { documentId: string; companyId: string | null; live: LiveDocument }): Promise<LiveEditorData> {
  await requirePermission(ctx, "generation", "read");
  const { state } = input.live;
  const versions = getScopedDb(ctx).generatedDocumentVersion;
  const by = [ctx.userId, ...Object.values(state.fields).map((field) => field.byId)].filter((id) => id !== null && id !== undefined);
  const effective = Object.hasOwn(state.fields, EFFECTIVE_DATE_KEY) ? (await loadEffectiveDates(ctx, [input.documentId])).get(input.documentId) : undefined;
  const [newest, made, paper, source, lists, everyone, names, canGive] = await Promise.all([
    versions.findFirst({ where: { documentId: input.documentId }, orderBy: { number: "desc" }, select: { number: true } }),
    loadMadeLive(ctx, input.documentId),
    loadLiveDocument(ctx, input.documentId).then((doc) => loadDocumentPaper(ctx, doc)),
    loadLiveSources(ctx, { companyId: input.companyId, state }),
    loadLiveLists(ctx, { companyId: input.companyId, state }),
    loadCompanyPeople(ctx, input.companyId),
    loadUserNames(ctx, by),
    effective && effective.agreed === "" ? mayGiveEffectiveDate(ctx, effective.agreementId) : null,
  ]);
  const dateInstead = effective && (effective.agreed || effective.activated) ? { text: dateInsteadText(sayEffectiveDate(effective)), forWords: effective.agreed !== "" } : null;
  return { number: newest?.number ?? 0, made: made && withEffectiveDate(made, effective), paper, source, lists, everyone, names: Object.fromEntries(names), added: signStoredSections(ctx, input.documentId, input.live), agreementDate: canGive === null ? null : { canGive }, dateInstead };
}
