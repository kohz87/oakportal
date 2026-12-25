import { Node } from "@tiptap/core";
import { OAK_SIGNATURE, SIGNATURE_FIELDS, type SignatureAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { fieldPlaceholder } from "@/lib/templates/field-look/field-placeholder";
import { FIELD_TOKEN } from "@/lib/templates/placeholder-token";
import { signatureLines } from "@/lib/templates/signatures/signature-lines";
import { SIGNATURE_PURPOSE_LABELS } from "@/lib/templates/signatures/signature-purpose-labels";
import { readSignatureAttrs } from "./read-signature-attrs";

const DATA = "data-oak-signature";

// A signature block, one piece between the paragraphs. It is drawn as it prints (signatures/signature-lines.ts): room to sign, the name,
// what the person signs as, and the date. Click it to choose its settings.
export const SignatureNode = Node.create({
  name: OAK_SIGNATURE,
  group: "block",
  atom: true,
  addAttributes() {
    return { role: { default: "", rendered: false }, fields: { default: [...SIGNATURE_FIELDS], rendered: false }, purpose: { default: null, rendered: false }, place: { default: null, rendered: false } };
  },
  parseHTML() {
    return [{ tag: "div[" + DATA + "]", getAttrs: (element) => readSignatureAttrs(element.getAttribute(DATA)) }];
  },
  renderHTML({ node }) {
    const { role, fields, purpose, place } = node.attrs as SignatureAttrs;
    const says = role.replace(FIELD_TOKEN, (_token, key: string) => fieldPlaceholder(key, null));
    const lines = signatureLines({ fields, place }, "", says).map(({ field, text, fill }) => ["span", field === "role" && says !== role ? { class: "oak-field-filled" } : {}, text + fill]);
    return ["div", { [DATA]: JSON.stringify({ role, fields, purpose, ...(place ? { place } : {}) }), class: "tpl-sign" }, ...(purpose ? [["span", { class: "tpl-sign-for" }, SIGNATURE_PURPOSE_LABELS[purpose]]] : []), ...lines];
  },
});
