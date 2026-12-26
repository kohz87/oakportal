import { liveEditorJson } from "@/components/editor/live-editor-json";
import type { GoneField } from "@/lib/live-doc/write-out-gone-fields";
import type { OpenedSetup } from "@/server/generation/setup/open-setup-documents";
import { documentAnswers } from "./document-answers";
import { dropSectionTicks } from "./drop-section-ticks";
import { goneFieldsText } from "./gone-fields-text";
import { keepSettled } from "./keep-settled";
import { keptWording } from "./kept-wording";
import { layWording } from "./lay-wording";
import { ownAnswers } from "./own-answers";
import type { OpenedCompany, OpenedDocument } from "./setup-types";
import type { WizardState } from "./wizard-types";

// What the page has after one company's documents were read again (opened): the batch, with the answers as the server settled them and without the switches it dropped, and each document with what
// somebody wrote in it laid over the new text. was: the company as the page held it.
export function takeReading(now: WizardState, was: OpenedCompany | undefined, companyId: string, opened: OpenedSetup): { state: WizardState; documents: OpenedDocument[]; problems: OpenedCompany["problems"] } {
  // First what was typed since: a document may not be there any more, or not fit.
  const before = was ? keptWording(now, { [companyId]: was }) : now;
  const told: OpenedCompany["problems"] = [];
  const documents = opened.documents.map((one) => {
    const { templateId } = one;
    const at = { companyId, templateId };
    const gone: GoneField[] = [];
    const next = layWording({ ...one, live: liveEditorJson(one.live) }, was?.documents.find((known) => known.templateId === templateId), before.wording[companyId]?.[templateId], ownAnswers(before.own, at).sections?.order ?? [], documentAnswers(before, at).masterValues, (field) => gone.push(field));
    if (!next.lost) told.push(...goneFieldsText(gone).map((message) => ({ message, templateId, gone: true as const })));
    return next;
  });
  const kept = opened.problems.reduce((state, { templateId, dropped }) => (templateId && dropped ? dropSectionTicks(state, { companyId, templateId }, dropped) : state), keepSettled(before, companyId, opened.settled));
  // The versions first seen are the ones the batch is made from, until somebody reads a template again.
  const seen = Object.fromEntries(before.templateIds.flatMap((one) => (opened.versions[one] === undefined ? [] : [[one, opened.versions[one]]])));
  return {
    state: { ...kept, versions: { ...seen, ...before.versions } },
    documents,
    // A company nobody spoke of again keeps what was told about it until it is read for another reason.
    problems: [...(was?.problems.filter((one) => one.gone) ?? []), ...told, ...opened.problems].filter((one, i, list) => list.findIndex((other) => other.message === one.message) === i),
  };
}
