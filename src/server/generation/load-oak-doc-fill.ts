import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import { buildSnapshotData } from "@/lib/templates/build-snapshot-data";
import { buildOakDocDates } from "@/lib/templates/oak-doc/build-oak-doc-dates";
import { buildOakDocValues } from "@/lib/templates/oak-doc/build-oak-doc-values";
import { formatFieldValues } from "@/lib/templates/fields/format-field-values";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { isPickSuppliedKey } from "@/lib/templates/party/is-pick-supplied-key";
import { AGREEMENT_SLOT_TAGS } from "@/lib/templates/oak-doc/agreement-prototype-tags";
import { isAgreementTag } from "@/lib/templates/oak-doc/is-agreement-tag";
import { fillPersonAnswers } from "@/lib/templates/oak-doc/fill-person-answers";
import type { OakDocFill } from "@/lib/templates/oak-doc/oak-doc-types";
import type { OakDocPersonAnswers, OakDocPersonField } from "@/lib/templates/oak-doc/person-field-types";
import { singaporeIsoDate } from "@/lib/templates/oak-doc/singapore-iso-date";
import { loadCompanySnapshot } from "@/server/templates/load-company-snapshot";
import type { ResolvedAnswers } from "./sources/resolve-company-answers";
import { agreementEntityItems } from "./agreement/agreement-entity-items";
import { loadOakDocAgreement } from "./agreement/load-oak-doc-agreement";
import { loadOakDocCompanyExtras } from "./load-oak-doc-company-extras";
import { loadOakDocItems, SINGLE_PICK_TAGS } from "./load-oak-doc-items";

// What one company's Word document is filled with: the same snapshot the other templates use (company record, primary contact, firm,
// current directors and shareholders), the registered address in parts, activities, auditor, the contact, officer, signer and
// representative lists, the batch's typed values for the fields only a person can answer, and who is generating it. `tags` are the
// control tags in the file (they say which lists to build). Conditions are decided on stored values (the entity type as its code),
// as in Oakcloud; the printed text stays plain words. The template's per-person questions are answered from personAnswers.
// Typed values print the way their field's type says (specs); picks say who the sections and single pickers list.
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
    specs?: readonly FieldSpec[];
    // The company's answers to person and fee questions; they win over a typed value of the same field.
    answers?: ResolvedAnswers;
    picks?: Readonly<Record<string, readonly string[]>> | null;
  },
): Promise<OakDocFill> {
  const snapshot = await loadCompanySnapshot(ctx, input.companyId);
  const today = new Date();
  const master: Record<string, string> = {};
  if (input.master && typeof input.master === "object" && !Array.isArray(input.master)) {
    for (const [key, value] of Object.entries(input.master)) if (typeof value === "string") master[key] = value;
  }
  const [extras, { items: listed, singles }] = await Promise.all([
    loadOakDocCompanyExtras(ctx, { companyId: input.companyId, incorporationIso: singaporeIsoDate(snapshot.company.incorporationDate) }),
    loadOakDocItems(ctx, { companyId: input.companyId, documentId: input.documentId, tags: input.tags, company: snapshot.company, picks: input.picks ?? null }),
  ]);
  let items = listed;
  // An engagement letter is made for an agreement: its services, fees and companies come from the agreement drafted for this document.
  const agreement = input.tags.some(isAgreementTag) ? await loadOakDocAgreement(ctx, { documentId: input.documentId }, input.tags.some((tag) => (AGREEMENT_SLOT_TAGS.serviceSections as readonly string[]).includes(tag))) : undefined;
  if (agreement && input.tags.includes("repeat.agreementEntities")) items = { ...items, "repeat.agreementEntities": await agreementEntityItems(ctx, agreement) };
  if (input.personFields && Object.keys(input.personFields).length > 0) {
    const filled = fillPersonAnswers({ items, fields: input.personFields, answers: input.personAnswers, shared: master });
    if (filled.issues.length > 0) {
      throw new ValidationError("Some answers about people need fixing before this document can be made. " + filled.issues.slice(0, 3).map((issue) => issue.message).join(" "));
    }
    items = filled.items;
  }
  // Agreement fields keep their own wording (below); every other typed value prints by its field's type.
  const typed = formatFieldValues(master, (input.specs ?? []).filter((spec) => !spec.key.startsWith("agreement.")));
  const values = buildOakDocValues({
    data: buildSnapshotData({ ...snapshot, today }),
    master: { ...typed.values, ...input.answers?.values },
    askedTags: input.askedTags,
    generatedBy: ctx.actorName ?? null,
    directorCount: items["repeat.directors"]?.length ?? 0,
    shareholderCount: items["repeat.shareholders"]?.length ?? 0,
    extra: extras.values,
  });
  const dates = { ...buildOakDocDates({ incorporationDate: snapshot.company.incorporationDate, today, master }), ...typed.dates, ...input.answers?.dates, ...extras.dates };
  const idKeys: Record<string, string> = { ...input.answers?.idKeys };
  // A record value changed for this batch stands in for the record's, and so does its date.
  const changed = input.answers?.record ?? { values: {}, dates: {} };
  for (const key of Object.keys(changed.values)) delete dates[key];
  Object.assign(values, changed.values);
  Object.assign(dates, changed.dates);
  // A single picker prints its one person, never the primary contact or a typed value; nobody chosen leaves its fields missing.
  for (const tag of SINGLE_PICK_TAGS) {
    if (!(tag in singles)) continue;
    for (const used of input.tags.filter((name) => name.startsWith(tag + ".") && isPickSuppliedKey(name))) {
      delete values[used];
      delete dates[used];
    }
    const picked = singles[tag];
    if (!picked) continue;
    Object.assign(values, picked.values);
    Object.assign(dates, picked.dates);
    if (picked.idKey) idKeys[tag + ".identificationNumber"] = picked.idKey;
  }
  return {
    values,
    dates,
    idKeys,
    items,
    agreement,
    conditionValues: snapshot.company.entityType ? { "company.entityType": snapshot.company.entityType } : {},
  };
}
