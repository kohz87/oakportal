import type { Node as ProseNode } from "@tiptap/pm/model";
import { nameMissingFields } from "@/lib/templates/name-missing-fields";
import { fieldNames } from "@/lib/templates/own-fields/field-names";
import { renderTemplateBody } from "@/lib/templates/render-template-body";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import { OAK_SECTION } from "@/lib/templates/sections/oak-node-schemas";
import type { PrintedCopy } from "@/lib/templates/sheets/sheet-types";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { tagPlaces } from "./tag-places";
import { withRule } from "./with-rule";

export type LibraryLook = { heading: string; numbered: boolean; numberStop: boolean };

// One section of the library printed alone, with its number and the heading that is kept beside it. Another section it names is a line about it.
export function printLibrary(doc: ProseNode, { heading, numbered, numberStop }: LibraryLook, follows: boolean): PrintedCopy {
  const tagged = withRule(tagPlaces(doc, doc.toJSON() as TiptapNode, 0), follows);
  const above: TiptapNode[] = heading.trim() === "" ? [] : [{ type: "paragraph", content: [{ type: "text", text: heading }] }];
  const section: TiptapNode = { type: OAK_SECTION, attrs: { ...newSectionAttrs("section", "", "required"), numbered, numberStop }, content: [...above, ...(tagged.content ?? [])] };
  const names = fieldNames(tagged, new Map());
  const body = renderTemplateBody({ ...tagged, content: [section] }, {}, new Map(), "preview", {}, undefined, names);
  return { body: nameMissingFields(body, null, names), font: "gelasio", ownNumbers: false };
}
