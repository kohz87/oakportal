import type { TiptapNode } from "../../../src/lib/templates/tiptap-types";

// Reusable closing lines ({{> sign-off}}).
export const SIGN_OFF_PARTIAL_DOC: TiptapNode = {
  type: "doc",
  content: [
    {type:"paragraph",content:[{type:"text",text:"Yours faithfully,"}]},
    {type:"paragraph",content:[{type:"text",text:"{{firm.name}}",marks:[{type:"bold"}]}]},
  ],
};
