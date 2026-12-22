import { expandBlocks } from "@/lib/templates/expand-blocks";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { fieldLabel } from "@/lib/labels/field-label";
import { formatTokenValue } from "@/lib/templates/format-token-value";
import { isMaskedId } from "@/lib/templates/is-masked-id";
import { lookupPath } from "@/lib/templates/lookup-path";
import { PLACEHOLDER_CATALOGUE } from "@/lib/templates/placeholder-catalogue";
import type { PartialMap, RenderContext, TemplateScope } from "@/lib/templates/render-types";
import type { SectionDecision } from "@/lib/templates/sections/decide-sections";
import { listPieces } from "@/lib/templates/sections/list-pieces";
import { listSections } from "@/lib/templates/sections/list-sections";
import { OAK_SECTION, type FieldAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { SectionNode } from "@/lib/templates/sections/sectioned-doc-schema";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { fieldSource } from "./field-source";
import { listFieldNodes } from "./list-field-nodes";
import type { LiveDocument } from "./live-document";
import type { LiveField, LiveSection, SectionDecider } from "./live-state-schema";
import { makeLivePeople } from "./make-live-people";
import { tokenNodes } from "./token-nodes";

export type MakeLiveInput = {
  template: TiptapNode;
  partials: PartialMap;
  // Which sections are on, and who decided it.
  decisions: readonly (Pick<SectionDecision, "id" | "on"> & { by: SectionDecider })[];
  // The values as they print, ID numbers masked.
  data: Record<string, unknown>;
  specs: readonly FieldSpec[];
  // Whose record each row of a list was read from ("officer:<id>"), and whose number each ID field holds.
  peopleIdKeys: Readonly<Record<string, readonly (string | null)[]>>;
  idKeys: Readonly<Record<string, string>>;
  // The company's name, shown beside the values copied from its record.
  companyName: string;
  at: string;
  byId: string | null;
};

// A live document from a template: the standard clauses copied in, each repeat written out once per person, each {{field}} a live field, the
// sections that are off parked with their fields. From here on the document has everything it needs and never looks at the template again.
export function makeLiveDocument(input: MakeLiveInput): LiveDocument {
  const { template, partials, data } = input;
  const { people, refs } = makeLivePeople(data, input.peopleIdKeys);
  const root: TemplateScope = { data, aliases: {} };
  const ctx: RenderContext = { mode: "preview", partials, sections: new Map(), numbers: { marks: new Map(), clauseLists: new Set(), sections: new Map() }, pageBreaks: new Set(), fields: new Map() };
  const fill = (blocks: readonly TiptapNode[]) =>
    expandBlocks(blocks, root, ctx).flatMap(({ node, scope }) =>
      tokenNodes(node, (key) => {
        const [head = "", ...rest] = key.split(".");
        const person = Object.hasOwn(scope.aliases, head) && rest.length > 0 ? refs.get(scope.aliases[head]) : undefined;
        return person ? { key: rest.join("."), person } : { key, person: null };
      }),
    );
  const taken = new Set(listSections(template).map((node) => node.attrs.id));
  const pieces = listPieces(template);
  // Text beside sections becomes a required section without a name, so that every part has one fixed place among the others.
  const parts: SectionNode[] = taken.size === 0 ? [] : pieces.map(({ section, blocks }, i) => {
    let id = "text-" + (i + 1);
    while (!section && taken.has(id)) id += "x";
    const content = fill(blocks);
    return { type: OAK_SECTION, attrs: section?.attrs ?? { id, title: "", use: "required", rule: null, numbered: false, pageBreakBefore: false, repeat: null }, content: content.length > 0 ? content : [{ type: "paragraph" }] };
  });
  const whole = taken.size === 0 ? fill(template.content ?? []) : [];
  const deciders = new Map(input.decisions.map((one) => [one.id, one]));
  const sections = parts.map((node): [string, LiveSection] => {
    const decision = deciders.get(node.attrs.id);
    // The unfilled text of a section that repeats is kept for people added later.
    const pattern = node.attrs.repeat ? { ...node, content: (pieces.find((piece) => piece.section?.attrs.id === node.attrs.id)?.blocks ?? []) as TiptapNode[] } : null;
    if (decision && !decision.on && decision.by !== "required") return [node.attrs.id, { on: false, by: decision.by, parked: node, pattern }];
    return [node.attrs.id, { on: true, by: decision?.by ?? "required", parked: null, pattern }];
  });
  const off = new Set(sections.flatMap(([id, one]) => (one.on ? [] : [id])));
  const on = parts.filter((node) => !off.has(node.attrs.id));
  const all: TiptapNode = { type: "doc", content: taken.size > 0 ? parts : whole };
  const used = listFieldNodes(all).map((node) => node.attrs as FieldAttrs);
  const ruleKeys = parts.flatMap(({ attrs: { rule, use } }) => (rule && use !== "required" ? [rule.field] : []));
  const fieldOrder = [...new Set([...used.filter((one) => !one.person).map((one) => one.key), ...ruleKeys])];
  // A detail the data does not hold is still a blank somebody can fill.
  for (const { key, person } of used) {
    const found = person && people[person.list]?.find((one) => one.key === person.key);
    if (found && !Object.hasOwn(found.fields, key)) found.fields[key] = { value: "", source: "company" };
  }
  const fieldOf = (key: string): LiveField => {
    const spec = input.specs.find((one) => one.key === key);
    const value = formatTokenValue(lookupPath(root, key)) ?? "";
    const idKey = Object.hasOwn(input.idKeys, key) && (value === "" || isMaskedId(value)) ? input.idKeys[key]! : null;
    const source = idKey ? "company" : fieldSource(key);
    return {
      value,
      type: spec?.type ?? (value.includes("\n") ? "textarea" : "text"),
      label: (spec?.label ?? PLACEHOLDER_CATALOGUE.find((one) => one.key === key)?.label ?? fieldLabel(key)).slice(0, 300),
      options: (spec?.choices ?? []).map((choice) => choice.value.slice(0, 200)).slice(0, 200),
      source,
      sourceNote: source === "company" ? input.companyName : null,
      idKey,
      at: input.at,
      byId: input.byId,
      ...(spec?.documentYear ? { documentYear: true as const } : {}),
    };
  };
  const content = taken.size > 0 ? on : whole.length > 0 ? whole : [{ type: "paragraph" }];
  return {
    doc: { type: "doc", content },
    state: {
      v: 1,
      fields: Object.fromEntries(fieldOrder.map((key) => [key, fieldOf(key)])),
      fieldOrder,
      sections: Object.fromEntries(sections),
      sectionOrder: sections.map(([id]) => id),
      people,
      removedPeople: {},
    },
  };
}
