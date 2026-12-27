import { EMPTY_DETAILS_HIDDEN, hidesEmptyDetails } from "@/lib/templates/empty-details/hides-empty-details";
import { expandBlocks } from "@/lib/templates/expand-blocks";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { fieldLabel } from "@/lib/labels/field-label";
import { storeFieldChoices } from "@/lib/templates/fields/store-field-choices";
import { formatTokenValue } from "@/lib/templates/format-token-value";
import { EFFECTIVE_DATE_KEY, EFFECTIVE_SAYS_KEY, TYPED_FOR_IT } from "@/lib/templates/agreement/is-signing-words";
import { isMaskedId } from "@/lib/templates/is-masked-id";
import type { OakDocAgreement } from "@/lib/templates/oak-doc/oak-doc-agreement-types";
import { lookupPath } from "@/lib/templates/lookup-path";
import { letterRule } from "@/lib/templates/letter/letter-rule";
import { listLetterMarks } from "@/lib/templates/letter/list-letter-marks";
import { readLetter } from "@/lib/templates/letter/read-letter";
import { stampLetter } from "@/lib/templates/letter/stamp-letter";
import { pageAttrs } from "@/lib/templates/margins/page-attrs";
import { numberDocument } from "@/lib/templates/numbering/number-document";
import { PLACEHOLDER_CATALOGUE } from "@/lib/templates/placeholder-catalogue";
import type { PartialMap, RenderContext, TemplateScope } from "@/lib/templates/render-types";
import type { SectionDecision } from "@/lib/templates/sections/decide-sections";
import { readRepeatRows } from "@/lib/templates/repeats/read-repeat-rows";
import { wholeRule } from "@/lib/templates/repeats/whole-rule";
import { isSectionNode } from "@/lib/templates/sections/is-section-node";
import { listSections } from "@/lib/templates/sections/list-sections";
import { nameLooseText } from "@/lib/templates/sections/name-loose-text";
import type { SectionNode } from "@/lib/templates/sections/sectioned-doc-schema";
import { nameSignatures } from "@/lib/templates/signatures/name-signatures";
import { ownPostRoles } from "@/lib/templates/signatures/own-post-roles";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { fieldSource } from "./field-source";
import { listFieldAttrs } from "./list-field-attrs";
import type { LiveDocument } from "./live-document";
import type { LiveField, LiveItemFields, LivePerson, LiveSection, LiveState, SectionDecider } from "./live-state-schema";
import { makeLivePeople } from "./make-live-people";
import { entryField } from "./people/entry-field";
import { liveListName } from "./people/live-list-name";
import { startPeople } from "./people/start-people";
import { toLivePerson } from "./people/to-live-person";
import { settleAliasRoles } from "./settle-alias-roles";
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
  // The people chosen for the repeated sections, by the name of their list (liveListName).
  people?: Readonly<Record<string, readonly LivePerson[]>>;
  // The record fields whose value was changed for the batch: theirs did not come from the record.
  changed?: ReadonlySet<string>;
  // What the questions about each listed person are called (own-fields/item-fields.ts).
  itemFields?: LiveItemFields;
  // The agreement an engagement letter is made for.
  agreement?: OakDocAgreement;
  // The section above the template's place for resolutions (templates/resolutions/resolutions-under.ts).
  resolutionsUnder?: string;
  // The company's name, shown beside the values copied from its record.
  companyName: string;
  at: string;
  byId: string | null;
};

// A live document from a template: the standard clauses copied in, each repeat and repeated section written
// out once per person, each {{field}} a live field, the
// sections that are off parked with their fields. From here on the document has everything it needs and never looks at the template again.
export function makeLiveDocument(input: MakeLiveInput): LiveDocument {
  const { partials, data } = input;
  const template = readLetter(input.template);
  // A document with text from before fonts could be chosen, its own or a standard clause's, prints that text as it always did.
  let rule = letterRule(template);
  const { people, refs } = makeLivePeople(data, input.peopleIdKeys);
  const root: TemplateScope = { data, aliases: {} };
  const ctx: RenderContext = { mode: "preview", partials, sections: new Map(), numbers: numberDocument([]), pageBreaks: new Set(), fields: new Map(), signatures: new Map() };
  const fill = (blocks: readonly TiptapNode[], repeat: SectionNode["attrs"]["repeat"] = null) =>
    expandBlocks(blocks, root, ctx).flatMap(({ node: written, scope, follows }) => {
      const node = ownPostRoles(written, repeat);
      if (follows === false && listLetterMarks(node).length > 0) rule = "kept";
      // Of repeats inside each other, the innermost is whose the block is.
      return tokenNodes(settleAliasRoles(node, scope, Object.values(scope.aliases).flatMap((row) => refs.get(row) ?? []).at(-1) ?? null), (key) => {
        const [head = "", ...rest] = key.split(".");
        const person = Object.hasOwn(scope.aliases, head) && rest.length > 0 ? refs.get(scope.aliases[head]) : undefined;
        return person ? { key: rest.join("."), person } : { key, person: null };
      });
    });
  // Text beside sections becomes a section too (name-loose-text.ts).
  const isWhole = listSections(template).length === 0;
  const parts: SectionNode[] = isWhole ? [] : nameLooseText(template).map((node) => {
    const content = nameSignatures(fill(node.content ?? [], node.attrs.repeat));
    return { ...node, content: content.length > 0 ? content : [{ type: "paragraph" }] };
  });
  const whole = isWhole ? nameSignatures(fill(template.content ?? [])) : [];
  const deciders = new Map(input.decisions.map((one) => [one.id, one]));
  const sections = parts.map((node): [string, LiveSection] => {
    const decision = deciders.get(node.attrs.id);
    if (decision && !decision.on && decision.by !== "required") return [node.attrs.id, { on: false, by: decision.by, parked: node, pattern: null }];
    return [node.attrs.id, { on: true, by: decision?.by ?? "required", parked: null, pattern: null }];
  });
  // The template's own font and spacing, and its page margins, when it has them, go with the text.
  const top = { type: "doc", ...pageAttrs(template) };
  const all: TiptapNode = { ...top, content: isWhole ? whole : parts };
  // A field about the entry of a repeated section's list is that entry's, so it is no question.
  const used = all.content!.flatMap((node) => {
    const repeat = isSectionNode(node) ? node.attrs.repeat : null;
    return listFieldAttrs([node]).filter((field) => field.person || !repeat || !entryField(field.key, repeat, { list: "", key: "" }));
  });
  const ruleKeys = parts.flatMap(({ attrs }) => (attrs.use !== "required" ? (wholeRule(attrs)?.field ?? []) : []));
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
    const says = key === EFFECTIVE_DATE_KEY ? formatTokenValue(lookupPath(root, EFFECTIVE_SAYS_KEY)) || null : null;
    const source = idKey ? "company" : input.changed?.has(key) || says === TYPED_FOR_IT ? "batch" : fieldSource(key);
    return {
      value,
      type: spec?.type ?? (value.includes("\n") ? "textarea" : "text"),
      label: (spec?.label ?? PLACEHOLDER_CATALOGUE.find((one) => one.key === key)?.label ?? fieldLabel(key)).slice(0, 300),
      options: storeFieldChoices((spec?.choices ?? []).slice(0, 200).map(({ value, label }) => ({ value: value.slice(0, 200), label: label.slice(0, 200) }))),
      source,
      sourceNote: source === "company" ? input.companyName : source === "agreement" ? says : null,
      idKey,
      at: input.at,
      byId: input.byId,
      ...(spec?.documentYear ? { documentYear: true as const } : {}),
      ...(spec?.help ? { help: spec.help.slice(0, 300) } : {}),
      ...(spec?.optional ? { optional: true as const } : {}),
    };
  };
  const state: LiveState = {
    v: 1,
    fields: Object.fromEntries(fieldOrder.map((key) => [key, fieldOf(key)])),
    fieldOrder,
    sections: Object.fromEntries(sections),
    sectionOrder: sections.map(([id]) => id),
    people,
    removedPeople: {},
    ...(input.agreement ? { agreement: input.agreement } : {}),
    ...(input.itemFields && Object.keys(input.itemFields).length > 0 ? { itemFields: input.itemFields } : {}),
    ...(input.resolutionsUnder !== undefined && deciders.has(input.resolutionsUnder) ? { resolutionsUnder: input.resolutionsUnder } : {}),
    ...(hidesEmptyDetails(template) ? { emptyDetails: EMPTY_DETAILS_HIDDEN } : {}),
  };
  // Resolutions are typed, not picked. Without any, one blank one stands there, so the gap is seen and can be filled.
  const lists = { ...input.people };
  for (const { attrs } of parts) {
    if (attrs.repeat !== "resolutions") continue;
    const rows = readRepeatRows(attrs, data);
    lists[liveListName(attrs)!] = (rows.length > 0 ? rows : [{ key: "1", values: { "resolution.heading": "", "resolution.wording": "" } }]).map((row) => toLivePerson(row, "batch"));
  }
  const made = !isWhole ? startPeople(all, state, lists) : { doc: { ...top, content: whole.length > 0 ? whole : [{ type: "paragraph" }] }, state };
  return { ...made, doc: stampLetter(made.doc, rule, made) };
}
