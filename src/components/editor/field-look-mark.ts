import { Mark } from "@tiptap/core";
import { fieldLookOf } from "@/lib/templates/field-look/field-look-of";
import { FIELD_LOOK } from "@/lib/templates/field-look/field-look-types";
import { readFieldLook } from "./read-field-look";

const DATA = "data-oak-field-look";

// How a field prints its value (field-look), on the text of its code or on the live field. What is typed after the field does not take it.
export const FieldLookMark = Mark.create({
  name: FIELD_LOOK,
  inclusive: false,
  addAttributes() {
    return { date: { default: null, rendered: false }, letterCase: { default: null, rendered: false }, paragraphs: { default: false, rendered: false } };
  },
  parseHTML() {
    return [{ tag: "span[" + DATA + "]", getAttrs: (element: HTMLElement) => readFieldLook(element.getAttribute(DATA)) ?? false }];
  },
  renderHTML({ mark }) {
    const look = fieldLookOf([{ type: FIELD_LOOK, attrs: mark.attrs }]);
    return ["span", look ? { [DATA]: JSON.stringify(look) } : {}, 0];
  },
});
