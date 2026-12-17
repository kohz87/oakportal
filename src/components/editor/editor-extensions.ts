import { Table, TableCell, TableHeader, TableRow } from "@tiptap/extension-table";
import { Image } from "@tiptap/extension-image";
import { TextAlign } from "@tiptap/extension-text-align";
import { Color, FontSize, TextStyle } from "@tiptap/extension-text-style";
import { FieldTokenHighlight } from "./field-token-highlight";
import StarterKit from "@tiptap/starter-kit";

// The editor's nodes and marks. Everything a template can produce is rendered by src/lib/templates/render-node.ts. Document mode (a
// generated document's finished text) also keeps pictures, text colour and font size: what the server's HTML cleaner keeps.
export function buildEditorExtensions({ documentMode = false }: { documentMode?: boolean } = {}) {
  return [
    ...(documentMode ? [Image.configure({ inline: true, allowBase64: true }), TextStyle, Color, FontSize] : []),
    StarterKit.configure({ heading: { levels: [1, 2, 3] } }),
    TextAlign.configure({ types: ["heading", "paragraph"] }),
    Table.configure({ resizable: false }),
    TableRow,
    TableHeader,
    TableCell,
    FieldTokenHighlight,
  ];
}
