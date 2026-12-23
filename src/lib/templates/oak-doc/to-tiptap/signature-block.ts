import { OAK_SIGNATURE, type SignatureAttrs, type SignaturePlace, type SignaturePurpose } from "@/lib/templates/sections/oak-node-schemas";
import { SIGNATURE_PURPOSE_LABELS } from "@/lib/templates/signatures/signature-purpose-labels";
import { addNote } from "./add-note";
import type { Block, Converter, Scope } from "./convert-types";

// A Word signature marker as a signature block with only the line to sign on: the letter's own lines under it give the name and the role. place: where that line stands in the file.
export function signatureBlock(cx: Converter, scope: Scope, purpose: SignaturePurpose, tag: string, place?: SignaturePlace): Block {
  addNote(cx, "changed", "signature-block", "The place to sign here (" + SIGNATURE_PURPOSE_LABELS[purpose] + ") is a signature block now, with a line to sign on.", tag);
  const attrs: SignatureAttrs = { role: "", fields: ["signature"], purpose, ...(place ? { place } : {}) };
  return { node: { type: OAK_SIGNATURE, attrs }, rule: scope.rule, repeat: scope.repeat, list: null, breakBefore: false, breakAfter: false, place: cx.place };
}
