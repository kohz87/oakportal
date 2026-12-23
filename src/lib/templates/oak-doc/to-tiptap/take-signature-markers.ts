import { isTag, type Element } from "domhandler";
import { detachNode } from "@/lib/templates/oak-doc/detach-node";
import { elementText } from "@/lib/templates/oak-doc/element-text";
import { findDescendants } from "@/lib/templates/oak-doc/find-descendants";
import { sdtPropertyVal } from "@/lib/templates/oak-doc/sdt-property-val";
import { unwrapSdt } from "@/lib/templates/oak-doc/unwrap-sdt";
import type { SignaturePurpose } from "@/lib/templates/sections/oak-node-schemas";
import type { Converter } from "./convert-types";
import { isMarkerText } from "./is-marker-text";
import { signaturePurposeOf } from "./signature-purpose-of";

// Takes the signature markers out of a line of text, so that each becomes a block under it. Wording a marker holds stays in the line. A marker
// in a text box is left: the box itself is not carried.
export function takeSignatureMarkers(cx: Converter, paragraph: Element): { purpose: SignaturePurpose; tag: string }[] {
  return findDescendants(paragraph, "w:sdt").flatMap((sdt) => {
    const tag = sdtPropertyVal(sdt, "tag");
    const purpose = signaturePurposeOf(tag);
    let holder = sdt.parent;
    while (holder && holder !== paragraph && isTag(holder) && holder.name !== "w:p") holder = holder.parent;
    if (!purpose || holder !== paragraph) return [];
    cx.accounted.add(sdt);
    if (isMarkerText(elementText(sdt)) && findDescendants(sdt, "w:sdt").length === 0) detachNode(sdt);
    else unwrapSdt(sdt);
    return [{ purpose, tag }];
  });
}
