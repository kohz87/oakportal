import { isTag, type ChildNode } from "domhandler";
import { childNamed } from "@/lib/templates/oak-doc/child-named";
import { CONDITION_TAG_PREFIX } from "@/lib/templates/oak-doc/condition-tag";
import { findDescendants } from "@/lib/templates/oak-doc/find-descendants";
import { sdtPropertyVal } from "@/lib/templates/oak-doc/sdt-property-val";
import { unwrapSdt } from "@/lib/templates/oak-doc/unwrap-sdt";
import type { Block, Converter, Scope } from "./convert-types";
import { enterControl } from "./enter-control";
import { fieldBlock } from "./field-block";
import { isSlotTag } from "./is-slot-tag";
import { isStructureTag } from "./is-structure-tag";
import { placeOf } from "./place-of";
import { noteWordPart } from "./note-word-part";
import { slotBlocks } from "./slot-blocks";
import { wordParagraph } from "./word-paragraph";
import { wordTable } from "./word-table";

const PARAGRAPH_ONLY = new Set(["w:pPr", "w:bookmarkStart", "w:bookmarkEnd", "w:proofErr"]);

// The blocks of a Word document, cell or control, in order, each with the condition and the list it depends on.
export function wordBlocks(cx: Converter, children: readonly ChildNode[], scope: Scope): Block[] {
  return children.filter(isTag).flatMap((child): Block[] => {
    if (child.name === "w:p") {
      // A condition around all the text of a paragraph is a condition on the paragraph.
      const parts = child.children.filter(isTag).filter((one) => !PARAGRAPH_ONLY.has(one.name));
      const alone = parts.length === 1 && parts[0]!.name === "w:sdt" ? parts[0]! : null;
      if (alone && isSlotTag(sdtPropertyVal(alone, "tag"))) return slotBlocks(cx, alone, scope);
      const only = alone && sdtPropertyVal(alone, "tag").startsWith(CONDITION_TAG_PREFIX) ? alone : null;
      if (!only) return [wordParagraph(cx, child, scope)];
      cx.place = (scope.inCell ? null : placeOf(child)) ?? cx.place;
      const inner = enterControl(cx, only, scope).scope;
      unwrapSdt(only);
      return [wordParagraph(cx, child, inner)];
    }
    if (child.name === "w:tbl") return wordTable(cx, child, scope);
    if (child.name === "w:sdt") {
      const tag = sdtPropertyVal(child, "tag");
      if (isSlotTag(tag)) return slotBlocks(cx, child, scope);
      if (!isStructureTag(tag) && findDescendants(child, "w:t").length > 0) return fieldBlock(cx, child, scope);
      cx.place = (scope.inCell ? null : placeOf(child)) ?? cx.place;
      const inner = enterControl(cx, child, scope);
      return wordBlocks(cx, inner.children, inner.scope);
    }
    return noteWordPart(cx, child) ? wordBlocks(cx, childNamed(child, "w:sdtContent")?.children ?? child.children, scope) : [];
  });
}
