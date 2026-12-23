import { liveListName } from "../../../src/lib/live-doc/people/live-list-name";
import { personFieldKey } from "../../../src/lib/live-doc/people/person-field-key";
import { toLivePerson } from "../../../src/lib/live-doc/people/to-live-person";
import { makeLiveDocument } from "../../../src/lib/live-doc/make-live-document";
import { renderLiveHtml } from "../../../src/lib/live-doc/render-live-html";
import { SAMPLE_AGREEMENT } from "../../../src/lib/templates/agreement/sample-agreement";
import { letterRule } from "../../../src/lib/templates/letter/letter-rule";
import { pageLetterOf } from "../../../src/lib/templates/letter/page-letter-of";
import { ownMarginsOf } from "../../../src/lib/templates/margins/own-margins-of";
import type { OakDocFill } from "../../../src/lib/templates/oak-doc/oak-doc-types";
import type { ConvertedOakDoc } from "../../../src/lib/templates/oak-doc/to-tiptap/convert-oak-doc";
import { decideSections } from "../../../src/lib/templates/sections/decide-sections";
import { listSections } from "../../../src/lib/templates/sections/list-sections";
import { sectionRuleValues } from "../../../src/lib/templates/sections/section-rule-values";
import type { TiptapNode } from "../../../src/lib/templates/tiptap-types";
import { wrapDocumentHtml } from "../../../src/server/generation/wrap-document-html";
import { prepareTemplateWrite } from "../../../src/server/templates/prepare-template-write";

// The page a document made from a converted template, as it is stored, prints, filled with the made-up answers its Word file was filled with (sample-fill.ts). It is made and printed the way generating one does.
export function sampleHtml({ doc, repeats }: Pick<ConvertedOakDoc, "doc" | "repeats">, fill: OakDocFill, data: Record<string, unknown>): string {
  const template = prepareTemplateWrite(doc).contentJson as unknown as TiptapNode;
  const sections = listSections(template);
  const live = makeLiveDocument({
    template,
    data,
    partials: new Map(),
    decisions: decideSections(sections, { values: sectionRuleValues(sections, data) }),
    specs: [],
    people: Object.fromEntries(
      sections.flatMap(({ attrs }) => {
        const list = attrs.repeat === "resolutions" ? null : liveListName(attrs);
        if (!list) return [];
        // A sample row holds what every list asks for; a person of a document has only what is theirs.
        const own = [personFieldKey(list, ""), "item."];
        const people = (fill.items[repeats[attrs.id] ?? ""] ?? []).map(({ values }, index) => toLivePerson({ key: String(index + 1), values: Object.fromEntries(Object.entries(values).filter(([key]) => own.some((name) => key.startsWith(name)))) }));
        return [[list, people]];
      }),
    ),
    peopleIdKeys: {},
    idKeys: {},
    agreement: SAMPLE_AGREEMENT,
    companyName: "",
    at: "2026-12-01T00:00:00.000Z",
    byId: null,
  });
  return wrapDocumentHtml(renderLiveHtml(live), pageLetterOf(live.doc) ?? "gelasio", letterRule(live.doc, live), ownMarginsOf(live.doc));
}
