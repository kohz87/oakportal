import type { TiptapNode } from "../../../src/lib/templates/tiptap-types";

// Reusable confidentiality paragraph ({{> confidentiality}}).
export const CONFIDENTIALITY_PARTIAL_DOC: TiptapNode = {
  type: "doc",
  content: [
    {type:"paragraph",content:[{type:"text",text:"Everything you share with us stays confidential and is used only to deliver these services. We keep client records for the period the law requires."}]},
  ],
};
