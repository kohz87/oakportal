import fc from "fast-check";
import { LIVE_FIELD_TYPES, LIVE_SOURCES, type LivePerson, type LiveSection, type LiveState, type RemovedPerson } from "@/lib/live-doc/live-state-schema";
import { SECTION_REPEATS, SECTION_USES, SIGNATURE_FIELDS, type SectionAttrs, type SectionRule } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { makeSectionNode } from "./make-section-node";

// Random valid values of the live-document contract, for property tests. Texts hold braces, markup, dots, line breaks and emoji on purpose.
export const wildText = fc.string({ maxLength: 30, unit: fc.constantFrom("a", "Z", "9", " ", "\n", "{{", "}}", "<b>", "&", '"', "\\", "•", "é", "😀", "\u2028") });
export const ids = fc.stringMatching(/^[A-Za-z0-9][A-Za-z0-9_-]{0,12}$/);
// Names every object already has are allowed as keys, so they are tried often.
export const keys = fc.oneof(fc.stringMatching(/^[A-Za-z][A-Za-z0-9_]{0,8}(\.[a-z]{1,5})?$/), fc.constantFrom("constructor", "toString", "hasOwnProperty", "company.name"));
const maskedIds = fc.constantFrom("", "S••••567D", "••••1234", "T••••9");
const idKeys = fc.constantFrom("officer:zz1", "shareholder:zz2", "contact:zz3");
const text: fc.Arbitrary<TiptapNode> = wildText.filter((t) => t !== "").map((t) => ({ type: "text", text: t }));

export const rules: fc.Arbitrary<SectionRule> = fc.oneof(
  fc.record({ field: keys, op: fc.constant("truthy" as const) }),
  fc.record({ field: keys, op: fc.constantFrom("equals" as const, "notEquals" as const), value: wildText }),
);

const person = fc.option(fc.record({ list: keys, key: ids }), { nil: null });
const inline: fc.Arbitrary<TiptapNode> = fc.oneof(
  text,
  fc.record({ key: keys, person }).map((attrs) => ({ type: "oakField", attrs })),
  ids.map((sectionId) => ({ type: "oakRef", attrs: { sectionId } })),
);
const block: fc.Arbitrary<TiptapNode> = fc.oneof(
  fc.array(inline, { maxLength: 4 }).map((content) => ({ type: "paragraph", attrs: { textAlign: null }, content })),
  fc.record({ role: wildText, fields: fc.subarray([...SIGNATURE_FIELDS], { minLength: 1 }) }).map((attrs) => ({ type: "oakSignature", attrs })),
);
export const blocks = fc.array(block, { minLength: 1, maxLength: 4 });

const attrsBesidesId = {
  title: wildText,
  rule: fc.option(rules, { nil: null }),
  numbered: fc.boolean(),
  pageBreakBefore: fc.boolean(),
  repeat: fc.option(fc.constantFrom(...SECTION_REPEATS), { nil: null }),
};
const bodies: fc.Arbitrary<{ attrs: Omit<SectionAttrs, "id">; content: TiptapNode[] }> = fc.record({
  attrs: fc.record({ ...attrsBesidesId, use: fc.constantFrom(...SECTION_USES) }),
  content: blocks,
});

export const sectionNodes = fc.tuple(ids, bodies).map(([id, body]) => makeSectionNode(id, body));
export const sectionedDocs: fc.Arbitrary<TiptapNode> = fc
  .tuple(fc.uniqueArray(ids, { maxLength: 4 }), fc.array(bodies, { minLength: 4, maxLength: 4 }), blocks)
  .map(([list, parts, loose]) => ({ type: "doc", content: list.length > 0 ? list.map((id, i) => makeSectionNode(id, parts[i]!)) : loose }));

const liveField = fc
  .record({
    value: wildText,
    type: fc.constantFrom(...LIVE_FIELD_TYPES),
    label: wildText,
    options: fc.array(wildText, { maxLength: 3 }),
    source: fc.constantFrom(...LIVE_SOURCES),
    sourceNote: fc.option(wildText, { nil: null }),
    idKey: fc.option(idKeys, { nil: null }),
    at: fc.date({ min: new Date("2000-01-01"), max: new Date("2100-01-01"), noInvalidDate: true }).map((d) => d.toISOString()),
    byId: fc.option(ids, { nil: null }),
  })
  .chain((field) => (field.idKey ? maskedIds.map((value) => ({ ...field, value })) : fc.constant(field)));

const liveSectionOf = (id: string): fc.Arbitrary<LiveSection> => {
  const pattern = fc.option(bodies.map((body) => makeSectionNode(id, body)), { nil: null });
  const parked = bodies.map((body) => makeSectionNode(id, { ...body, attrs: { ...body.attrs, use: body.attrs.use === "required" ? "on" : body.attrs.use } }));
  return fc.oneof(
    fc.record({ on: fc.constant(true as const), by: fc.constantFrom("required", "person", "batch", "rule", "default"), parked: fc.constant(null), pattern }),
    fc.record({ on: fc.constant(false as const), by: fc.constantFrom("person", "batch", "rule", "default"), parked, pattern }),
  );
};

const personBody = fc.record({
  idKey: fc.option(idKeys, { nil: null }),
  fields: fc.record({
    name: fc.record({ value: wildText, source: fc.constantFrom(...LIVE_SOURCES) }),
    idNumber: fc.record({ value: maskedIds, source: fc.constantFrom(...LIVE_SOURCES) }),
  }),
});
const people = fc
  .tuple(fc.uniqueArray(ids, { maxLength: 5 }), fc.array(personBody, { minLength: 5, maxLength: 5 }), fc.nat(5), sectionNodes)
  .map(([list, parts, cut, copy]) => {
    const all: LivePerson[] = list.map((key, i) => ({ key, ...parts[i]! }));
    const removed: RemovedPerson[] = all.slice(cut).map((one) => ({ ...one, parked: { [copy.attrs.id]: copy } }));
    return { here: all.slice(0, cut), removed };
  });

export const liveStates: fc.Arbitrary<LiveState> = fc
  .record({ fieldKeys: fc.uniqueArray(keys, { maxLength: 5 }), sectionIds: fc.uniqueArray(ids, { maxLength: 4 }), directors: people, shareholders: people })
  .chain(({ fieldKeys, sectionIds, directors, shareholders }) =>
    fc.record({
      v: fc.constant(1 as const),
      fields: fc.tuple(...fieldKeys.map(() => liveField)).map((list) => Object.fromEntries(list.map((field, i) => [fieldKeys[i]!, field]))),
      fieldOrder: fc.constant(fieldKeys),
      sections: fc.tuple(...sectionIds.map(liveSectionOf)).map((list) => Object.fromEntries(list.map((one, i) => [sectionIds[i]!, one]))),
      sectionOrder: fc.constant(sectionIds),
      people: fc.constant({ directors: directors.here, shareholders: shareholders.here }),
      removedPeople: fc.constant({ directors: directors.removed, shareholders: shareholders.removed }),
    }),
  );
