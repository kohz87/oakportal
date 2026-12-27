import type { DetailChange } from "@/lib/diff/detail-change";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import { fieldNames } from "@/lib/templates/own-fields/field-names";
import { OAK_SECTION, sectionAttrsSchema, type SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { changeOf } from "./change-of";
import { describeSection } from "./describe-section";

// What changed about the sections themselves: added, removed, renamed, moved, or with other settings or another rule. The words inside
// them are compared with the text. A section is followed by its id.
export function sectionChanges(before: unknown, after: unknown): DetailChange[] {
  const read = (doc: unknown): Map<string, SectionAttrs> =>
    new Map(
      (isTiptapNode(doc) ? (doc.content ?? []) : []).flatMap((node) => {
        const parsed = node.type === OAK_SECTION ? sectionAttrsSchema.safeParse(node.attrs) : null;
        return parsed?.success ? [[parsed.data.id, parsed.data] as const] : [];
      }),
    );
  // Both as the fields are called now: a new name alone changes nothing about a section.
  const fields = new Map([...fieldNames(before, new Map()), ...fieldNames(after, new Map())]);
  const old = read(before);
  const now = read(after);
  const title = (section: SectionAttrs) => section.title || "Untitled";
  const names = (list: Map<string, SectionAttrs>, other: Map<string, SectionAttrs>) => [...list.values()].filter((section) => other.has(section.id));
  const ids = [...new Set([...now.keys(), ...old.keys()])];
  const settings = ids.flatMap((id) => {
    const was = old.get(id);
    const is = now.get(id);
    const label = "Section “" + title((is ?? was)!) + "”";
    return [
      ...(was && is ? changeOf(label + ", name", title(was), title(is)) : []),
      ...changeOf(label, was ? describeSection(was, fields) : null, is ? describeSection(is, fields) : null),
    ];
  });
  const kept = { old: names(old, now), now: names(now, old) };
  const moved = kept.old.some((section, index) => section.id !== kept.now[index]?.id);
  return [...settings, ...(moved ? [{ label: "Order of sections", before: kept.old.map(title).join(", "), after: kept.now.map(title).join(", ") }] : [])];
}
