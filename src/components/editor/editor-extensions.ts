import { Table, TableCell, TableHeader, TableRow } from "@tiptap/extension-table";
import { TextAlign } from "@tiptap/extension-text-align";
import { FieldTokenHighlight } from "./field-token-highlight";
import StarterKit from "@tiptap/starter-kit";

// The editor's nodes and marks. Everything it can produce is rendered by src/lib/templates/render-node.ts.
export function buildEditorExtensions() {
  return [
    StarterKit.configure({ heading: { levels: [1, 2, 3] } }),
    TextAlign.configure({ types: ["heading", "paragraph"] }),
    Table.configure({ resizable: false }),
    TableRow,
    TableHeader,
    TableCell,
    FieldTokenHighlight,
  ];
}
