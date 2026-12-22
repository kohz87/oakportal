import { Node } from "@tiptap/core";
import { OAK_SIGNATURE, SIGNATURE_FIELDS, type SignatureAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { readSignatureAttrs } from "./read-signature-attrs";

const DATA = "data-oak-signature";

// A signature block, one piece between the paragraphs. It is drawn with the lines it prints (render-signature.ts): room to sign, the name,
// what the person signs as, and the date. Click it to choose its settings.
export const SignatureNode = Node.create({
  name: OAK_SIGNATURE,
  group: "block",
  atom: true,
  addAttributes() {
    return { role: { default: "", rendered: false }, fields: { default: [...SIGNATURE_FIELDS], rendered: false } };
  },
  parseHTML() {
    return [{ tag: "div[" + DATA + "]", getAttrs: (element) => readSignatureAttrs(element.getAttribute(DATA)) }];
  },
  renderHTML({ node }) {
    const { role, fields } = node.attrs as SignatureAttrs;
    const lines = [...(fields.includes("signature") ? ["Signature"] : []), ...(fields.includes("name") ? ["Name"] : []), ...(role.trim() ? [role] : []), ...(fields.includes("date") ? ["Date"] : [])];
    return ["div", { [DATA]: JSON.stringify({ role, fields }), class: "tpl-sign" + (fields.includes("signature") ? " room" : "") }, ...lines.map((line) => ["span", {}, line])];
  },
});
