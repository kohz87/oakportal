import { makeLiveDocument, type MakeLiveInput } from "@/lib/live-doc/make-live-document";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { liveListName } from "@/lib/live-doc/people/live-list-name";
import { toLivePerson } from "@/lib/live-doc/people/to-live-person";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { readRepeatRows } from "@/lib/templates/repeats/read-repeat-rows";
import { decideSections, type SectionTicks } from "@/lib/templates/sections/decide-sections";
import { listSections } from "@/lib/templates/sections/list-sections";
import { sectionRuleValues } from "@/lib/templates/sections/section-rule-values";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

// A live document made from a template in a test, with the sections its rules, defaults and these ticks give, and the people the data lists for its
// repeated sections.
export function makeLiveExample(template: TiptapNode, data: Record<string, unknown>, extra: Partial<Pick<MakeLiveInput, "partials" | "idKeys" | "peopleIdKeys">> & { specs?: FieldSpec[]; ticks?: SectionTicks; resolutionsUnder?: string } = {}): LiveDocument {
  const sections = listSections(template);
  return makeLiveDocument({
    template,
    data,
    partials: extra.partials ?? new Map(),
    decisions: decideSections(sections, { person: extra.ticks, values: sectionRuleValues(sections, data) }),
    specs: extra.specs ?? [],
    resolutionsUnder: extra.resolutionsUnder,
    people: Object.fromEntries(sections.flatMap(({ attrs }) => (attrs.repeat && attrs.repeat !== "resolutions" ? [[liveListName(attrs)!, readRepeatRows(attrs, data).map((row) => toLivePerson(row, "company"))]] : []))),
    peopleIdKeys: extra.peopleIdKeys ?? {},
    idKeys: extra.idKeys ?? {},
    companyName: "ZZ Kopi Lane Pte. Ltd.",
    at: "2026-12-23T01:02:03.000Z",
    byId: "zz-user",
  });
}
