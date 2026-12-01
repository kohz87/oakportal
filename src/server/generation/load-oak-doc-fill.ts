import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import { buildSnapshotData } from "@/lib/templates/build-snapshot-data";
import { buildOakDocDates } from "@/lib/templates/oak-doc/build-oak-doc-dates";
import { buildOakDocItems } from "@/lib/templates/oak-doc/build-oak-doc-items";
import { buildOakDocListItems } from "@/lib/templates/oak-doc/build-oak-doc-list-items";
import { buildOakDocValues } from "@/lib/templates/oak-doc/build-oak-doc-values";
import { isAgreementTag } from "@/lib/templates/oak-doc/is-agreement-tag";
import { fillPersonAnswers } from "@/lib/templates/oak-doc/fill-person-answers";
import type { OakDocFill } from "@/lib/templates/oak-doc/oak-doc-types";
import type { OakDocPersonAnswers, OakDocPersonField } from "@/lib/templates/oak-doc/person-field-types";
import { singaporeIsoDate } from "@/lib/templates/oak-doc/singapore-iso-date";
import { loadCompanySnapshot } from "@/server/templates/load-company-snapshot";
import { agreementEntityItems } from "./agreement/agreement-entity-items";
import { loadOakDocAgreement } from "./agreement/load-oak-doc-agreement";
import { loadOakDocCompanyExtras } from "./load-oak-doc-company-extras";
import { loadOakDocPeople } from "./load-oak-doc-people";

// What one company's Word document is filled with: the same snapshot the other templates use (company record, primary contact, firm,
// current directors and shareholders), the registered address in parts, activities, auditor, the contact, officer, signer and
// representative lists, the batch's typed values for the fields only a person can answer, and who is generating it. `tags` are the
// control tags in the file (they say which lists to build). Conditions are decided on stored values (the entity type as its code),
// as in Oakcloud; the printed text stays plain words. The template's per-person questions are answered from personAnswers.
export async function loadOakDocFill(
  ctx: Ctx,
  input: {
    companyId: string;
    documentId: string;
    master: unknown;
    askedTags: readonly string[];
    tags: readonly string[];
    // The template's per-person questions (by section of people) and what was answered for this company.
    personFields?: Readonly<Record<string, readonly OakDocPersonField[]>>;
    personAnswers?: Readonly<OakDocPersonAnswers>;
  },
): Promise<OakDocFill> {
  const snapshot = await loadCompanySnapshot(ctx, input.companyId);
  const today = new Date();
  const master: Record<string, string> = {};
  if (input.master && typeof input.master === "object" && !Array.isArray(input.master)) {
    for (const [key, value] of Object.entries(input.master)) if (typeof value === "string") master[key] = value;
  }
  const [extras, people] = await Promise.all([
    loadOakDocCompanyExtras(ctx, { companyId: input.companyId, incorporationIso: singaporeIsoDate(snapshot.company.incorporationDate) }),
    loadOakDocPeople(ctx, { companyId: input.companyId, documentId: input.documentId }),
  ]);
  let items = { ...buildOakDocItems(snapshot.company), ...buildOakDocListItems(input.tags, people) };
  // An engagement letter is made for an agreement: its services, fees and companies come from the agreement drafted for this document.
  const agreement = input.tags.some(isAgreementTag) ? await loadOakDocAgreement(ctx, input.documentId) : undefined;
  if (agreement && input.tags.includes("repeat.agreementEntities")) items = { ...items, "repeat.agreementEntities": await agreementEntityItems(ctx, agreement) };
  if (input.personFields && Object.keys(input.personFields).length > 0) {
    const filled = fillPersonAnswers({ items, fields: input.personFields, answers: input.personAnswers, shared: master });
    if (filled.issues.length > 0) {
      throw new ValidationError("Some answers about people need fixing before this document can be made. " + filled.issues.slice(0, 3).map((issue) => issue.message).join(" "));
    }
    items = filled.items;
  }
  const values = buildOakDocValues({
    data: buildSnapshotData({ ...snapshot, today }),
    master,
    askedTags: input.askedTags,
    generatedBy: ctx.actorName ?? null,
    directorCount: items["repeat.directors"]?.length ?? 0,
    shareholderCount: items["repeat.shareholders"]?.length ?? 0,
    extra: extras.values,
  });
  return {
    values,
    dates: { ...buildOakDocDates({ incorporationDate: snapshot.company.incorporationDate, today, master }), ...extras.dates },
    items,
    agreement,
    conditionValues: snapshot.company.entityType ? { "company.entityType": snapshot.company.entityType } : {},
  };
}
