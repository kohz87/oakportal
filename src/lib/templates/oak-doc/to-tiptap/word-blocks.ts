import { isTag, type ChildNode } from "domhandler";
import { blockText } from "@/lib/templates/block-text";
import { isBlankBlock } from "@/lib/templates/is-blank-block";
import { childNamed } from "@/lib/templates/oak-doc/child-named";
import { CONDITION_TAG_PREFIX } from "@/lib/templates/oak-doc/condition-tag";
import { findDescendants } from "@/lib/templates/oak-doc/find-descendants";
import { sdtPropertyVal } from "@/lib/templates/oak-doc/sdt-property-val";
import { unwrapSdt } from "@/lib/templates/oak-doc/unwrap-sdt";
import type { Block, Converter, Scope } from "./convert-types";
import { dropSigningSpace } from "./drop-signing-space";
import { enterControl } from "./enter-control";
import { fieldBlock } from "./field-block";
import { isMarkerText } from "./is-marker-text";
import { isSlotTag } from "./is-slot-tag";
import { isStructureTag } from "./is-structure-tag";
import { placeOf } from "./place-of";
import { noteWordPart } from "./note-word-part";
import { signatureBlock } from "./signature-block";
import { signaturePurposeOf } from "./signature-purpose-of";
import { slotBlocks } from "./slot-blocks";
import { takeSignatureMarkers } from "./take-signature-markers";
import { wordParagraph } from "./word-paragraph";
import { wordTable } from "./word-table";

const PARAGRAPH_ONLY = new Set(["w:pPr", "w:bookmarkStart", "w:bookmarkEnd", "w:proofErr"]);

// The blocks of a Word document, cell or control, in order, each with the condition and the list it depends on.
export function wordBlocks(cx: Converter, children: readonly ChildNode[], scope: Scope): Block[] {
  const blocks = children.filter(isTag).flatMap((child): Block[] => {
    if (child.name === "w:p") {
      const markers = takeSignatureMarkers(cx, child);
      if (markers.length > 0) {
        const line = wordBlocks(cx, [child], scope);
        return [...(line.length === 1 && isBlankBlock(line[0]!.node) && !line[0]!.breakBefore && !line[0]!.breakAfter ? [] : line), ...markers.map(({ purpose, tag }) => signatureBlock(cx, scope, purpose, tag))];
      }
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
      const purpose = signaturePurposeOf(tag);
      if (purpose) {
        cx.accounted.add(child);
        const signature = signatureBlock(cx, scope, purpose, tag);
        // Wording inside the marker stays, under the line.
        return [signature, ...wordBlocks(cx, childNamed(child, "w:sdtContent")?.children ?? [], scope).filter(({ node, breakBefore, breakAfter }) => breakBefore || breakAfter || node.type !== "paragraph" || !isMarkerText(blockText(node)))];
      }
      if (!isStructureTag(tag) && findDescendants(child, "w:t").length > 0) return fieldBlock(cx, child, scope);
      cx.place = (scope.inCell ? null : placeOf(child)) ?? cx.place;
      const inner = enterControl(cx, child, scope);
      return wordBlocks(cx, inner.children, inner.scope);
    }
    return noteWordPart(cx, child) ? wordBlocks(cx, childNamed(child, "w:sdtContent")?.children ?? child.children, scope) : [];
  });
  return dropSigningSpace(blocks);
}
