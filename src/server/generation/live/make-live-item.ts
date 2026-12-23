import type { Ctx } from "@/lib/ctx/types";
import { findLiveDocProblem } from "@/lib/live-doc/find-live-doc-problem";
import { newId } from "@/lib/ids/new-id";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { liveListName } from "@/lib/live-doc/people/live-list-name";
import { toLivePerson } from "@/lib/live-doc/people/to-live-person";
import { livePlaceholderData } from "@/lib/live-doc/live-placeholder-data";
import { liveStateSchema } from "@/lib/live-doc/live-state-schema";
import { makeLiveDocument } from "@/lib/live-doc/make-live-document";
import { maskTypedIds, type TypedIds } from "@/lib/live-doc/mask-typed-ids";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import { formatTokenValue } from "@/lib/templates/format-token-value";
import { isBlankHtml } from "@/lib/templates/is-blank-html";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import { lookupPath } from "@/lib/templates/lookup-path";
import { withRecordChanges } from "@/lib/templates/record-fields/with-record-changes";
import type { OakDocAgreement } from "@/lib/templates/oak-doc/oak-doc-agreement-types";
import { repeatListTag } from "@/lib/templates/repeats/repeat-list-tag";
import type { PartialMap } from "@/lib/templates/render-types";
import { sectionedDocSchema } from "@/lib/templates/sections/sectioned-doc-schema";
import type { TemplateData } from "@/lib/templates/template-data-types";
import { loadPrintData } from "../load-print-data";
import type { BatchTemplate } from "../sections/load-batch-templates";
import type { ItemParts } from "../sections/load-item-parts";
import { readItemDeciders } from "../sections/read-item-deciders";
import { withMasterValues } from "../with-master-values";

// whole: the same document with the ID numbers typed for it as they were typed, for the page of the person who typed them. record: what the records
// gave, without the values changed for this batch.
export type MadeLive = { live: LiveDocument; whole: LiveDocument; record: TemplateData; data: TemplateData; typedIds: TypedIds };

// The live document of one batch item, with the masked data it was made from and the full ID numbers typed for it. Null when the template has no editor text to make one from
// (only stored HTML), or its text is damaged: such a draft is made the older way. wordValues: the company fields as a Word template prints them.
export async function makeLiveItem(
  ctx: Ctx,
  input: { template: BatchTemplate; partials: PartialMap; parts: ItemParts; configuration: unknown; companyId: string; agreement?: OakDocAgreement; wordValues?: Readonly<Record<string, string>> },
): Promise<MadeLive | null> {
  const { template, parts } = input;
  if (!isTiptapNode(template.contentJson)) return null;
  const loaded = await loadPrintData(ctx, input.companyId, { idFields: [], idKeys: {}, documentYearEnd: parts.yearEnd, mayPrint: false, secrets: new Set() });
  const record = withRecordChanges(loaded.data, input.wordValues ?? {});
  const data = withMasterValues(parts.typed, withRecordChanges(record, parts.answers.record.values));
  const deciders = readItemDeciders(input.configuration);
  const whole = makeLiveDocument({
    template: template.contentJson,
    partials: input.partials,
    decisions: parts.decisions.map(({ id, on, by }) => ({ id, on, by: deciders[id] ?? by })),
    data: { ...data, ...parts.answers.typedIds },
    specs: parts.specs,
    peopleIdKeys: loaded.peopleIdKeys,
    idKeys: parts.answers.idKeys,
    changed: new Set(Object.keys(parts.answers.record.values)),
    people: Object.fromEntries(template.sections.flatMap(({ attrs }) => {
      const tag = repeatListTag(attrs);
      return tag === null || !parts.people[tag] ? [] : [[liveListName(attrs)!, parts.people[tag].map((person) => toLivePerson(person))]];
    })),
    agreement: input.agreement,
    companyName: formatTokenValue(lookupPath({ data, aliases: {} }, "company.name")) ?? "",
    at: new Date().toISOString(),
    byId: ctx.userId,
  });
  const { live, typedIds } = maskTypedIds(whole, {}, newId);
  const onlyStoredHtml = live.state.sectionOrder.length === 0 && isBlankHtml(renderLiveHtml(live)) && !isBlankHtml(template.content);
  const nothingOn = !live.doc.content?.length;
  if (onlyStoredHtml || nothingOn || !sectionedDocSchema.safeParse(live.doc).success || !liveStateSchema.safeParse(live.state).success || findLiveDocProblem(live)) return null;
  return { live, whole, record, data: livePlaceholderData(data, live.state), typedIds };
}
