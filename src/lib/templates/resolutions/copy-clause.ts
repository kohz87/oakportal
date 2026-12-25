import { isRecord } from "@/lib/db/is-record";
import { fieldLabel } from "@/lib/labels/field-label";
import { settingMatchesEntry } from "@/lib/templates/fields/setting-matches-entry";
import { FIELD_TOKEN } from "@/lib/templates/placeholder-token";
import { fieldsBySection } from "@/lib/templates/sections/fields-by-section";
import { isSectionNode } from "@/lib/templates/sections/is-section-node";
import { isCompanyDerivedKey } from "@/lib/templates/is-company-derived-key";
import { repeatListTag } from "@/lib/templates/repeats/repeat-list-tag";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { copyKey } from "./copy-key";
import type { ResolutionClause } from "./resolution-clause";

// What is the same for the whole document, however often a clause stands in it.
const SHARED = new Set(["resolution", "agreement", "system", "item", "director", "signer"]);

// A clause as the second, third … resolution made from it has it: its questions and its lists of people are its own, named after the first ones with the number behind. What the
// company's record or the document answers is the same in each.
export function copyClause(clause: ResolutionClause, copy: number): ResolutionClause {
  const { doc, placeholders } = clause;
  if (!doc) return clause;
  const keys = new Map(fieldsBySection(doc).flatMap(({ key }) => (isCompanyDerivedKey(key) || SHARED.has(key.split(".")[0]!) ? [] : [[key, copyKey(key, copy)] as const])));
  const named = (label: string) => label + " (" + copy + ")";
  const tags = new Map<string, string>();
  const words = (text: string) => text.replace(FIELD_TOKEN, (token, key: string) => (keys.has(key) ? "{{" + keys.get(key)! + "}}" : token));
  const renew = (node: TiptapNode): TiptapNode => {
    let attrs = node.attrs;
    if (typeof attrs?.role === "string") attrs = { ...attrs, role: words(attrs.role) };
    if (isSectionNode(node)) {
      const { rule, repeat, title } = node.attrs;
      attrs = { ...node.attrs, ...(repeat === "contacts" ? { title: named(title).slice(-200) } : {}), rule: rule && keys.has(rule.field) ? { ...rule, field: keys.get(rule.field)! } : rule };
      const was = repeatListTag(node.attrs);
      if (was !== null) tags.set(was, repeatListTag(attrs as typeof node.attrs)!);
    }
    return { ...node, ...(attrs ? { attrs } : {}), ...(node.text === undefined ? {} : { text: words(node.text) }), ...(node.content ? { content: node.content.map(renew) } : {}) };
  };
  const copied = renew(doc);
  const fields = [...keys].map(([was, key]) => {
    const entry = placeholders.find((one) => settingMatchesEntry(one, was));
    const known: Record<string, unknown> = isRecord(entry) ? entry : { type: "field" };
    return { ...known, key, label: named(typeof known.label === "string" && known.label.trim() ? known.label.trim() : fieldLabel(was)) };
  });
  const rest = placeholders.filter((one) => ![...keys.keys()].some((key) => settingMatchesEntry(one, key)));
  const listed = rest.map((one) => (isRecord(one) && typeof one.repeaterTag === "string" && tags.has(one.repeaterTag) ? { ...one, repeaterTag: tags.get(one.repeaterTag) } : one));
  return { ...clause, doc: copied, placeholders: [...fields, ...listed] };
}
