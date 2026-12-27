import { Node } from "@tiptap/core";
import { DOMSerializer } from "@tiptap/pm/model";
import { nameFields } from "./name-fields";
import { OAK_SIGNATURE, SIGNATURE_FIELDS, type SignatureAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { fieldPlaceholder } from "@/lib/templates/field-look/field-placeholder";
import { FIELD_TOKEN } from "@/lib/templates/placeholder-token";
import { signatureLines } from "@/lib/templates/signatures/signature-lines";
import { SIGNATURE_PURPOSE_LABELS } from "@/lib/templates/signatures/signature-purpose-labels";
import { readSignatureAttrs } from "./read-signature-attrs";

// What token-decorations.ts tells a block of the fields it names that somebody called something: a key and its name, a line each. Text, so that the editor sees when it changed.
export type SignatureNames = { signNames: string };

const DATA = "data-oak-signature";

// A signature block, one piece between the paragraphs. It is drawn as it prints (signatures/signature-lines.ts): room to sign, the name,
// what the person signs as, and the date. Click it to choose its settings.
export const SignatureNode = Node.create({
  name: OAK_SIGNATURE,
  group: "block",
  atom: true,
  // Drawn again when a field it names gets another name (token-decorations.ts says which).
  addNodeView() {
    return ({ node, decorations }) => {
      const { dom } = DOMSerializer.renderSpec(document, node.type.spec.toDOM!(node));
      const name = (list: readonly { spec?: unknown }[]) => nameFields(dom as HTMLElement, new Map(list.flatMap((one) => (one.spec as Partial<SignatureNames> | undefined)?.signNames?.split("\n").map((line) => line.split("\t") as [string, string]) ?? [])));
      name(decorations);
      return {
        dom,
        ignoreMutation: () => true,
        update: (next, list) => {
          if (!next.sameMarkup(node)) return false;
          name(list);
          return true;
        },
      };
    };
  },
  addAttributes() {
    return { role: { default: "", rendered: false }, fields: { default: [...SIGNATURE_FIELDS], rendered: false }, purpose: { default: null, rendered: false }, place: { default: null, rendered: false } };
  },
  parseHTML() {
    return [{ tag: "div[" + DATA + "]", getAttrs: (element) => readSignatureAttrs(element.getAttribute(DATA)) }];
  },
  renderHTML({ node }) {
    const { role, fields, purpose, place } = node.attrs as SignatureAttrs;
    // Each field of what it says is a piece of its own, which gets the name somebody gave it (name-fields.ts).
    const said = role.split(/(\{\{[^{}]*\}\})/).filter(Boolean).map((part) => {
      const key = [...part.matchAll(FIELD_TOKEN)][0]?.[1];
      return key ? ["span", { "data-field": key }, fieldPlaceholder(key, null)] : part;
    });
    const isFilled = said.some((part) => typeof part !== "string");
    const lines = signatureLines({ fields, place }, "", role).map(({ field, text, fill }) => (field === "role" ? ["span", isFilled ? { class: "oak-field-filled" } : {}, ...said] : ["span", {}, text + fill]));
    return ["div", { [DATA]: JSON.stringify({ role, fields, purpose, ...(place ? { place } : {}) }), class: "tpl-sign" }, ...(purpose ? [["span", { class: "tpl-sign-for" }, SIGNATURE_PURPOSE_LABELS[purpose]]] : []), ...lines];
  },
});
