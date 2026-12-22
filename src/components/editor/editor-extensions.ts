import { Table, TableCell, TableHeader, TableRow } from "@tiptap/extension-table";
import { Image } from "@tiptap/extension-image";
import { TextAlign } from "@tiptap/extension-text-align";
import { Color, FontSize, TextStyle } from "@tiptap/extension-text-style";
import { FieldTokenHighlight } from "./field-token-highlight";
import { KeptLayout } from "./kept-layout";
import { NumberMark } from "./number-mark";
import { RefNode } from "./ref-node";
import { SectionDocument } from "./section-document";
import { SectionNode } from "./section-node";
import { SectionUpkeep } from "./section-upkeep";
import { SignatureNode } from "./signature-node";
import StarterKit from "@tiptap/starter-kit";

// The editor's nodes and marks. Everything a template can produce is rendered by src/lib/templates/render-node.ts. Document mode (a
// generated document's finished text) also keeps pictures, text colour, font size, page breaks and clause numbers: what the server's HTML cleaner keeps. The template
// editor has sections, references to them and signature blocks; a partial has none, because it is itself placed inside a section.
export function buildEditorExtensions({ documentMode = false, sections = false }: { documentMode?: boolean; sections?: boolean } = {}) {
  return [
    ...(documentMode ? [Image.configure({ inline: true, allowBase64: true }), TextStyle, Color, FontSize, KeptLayout, NumberMark] : []),
    ...(sections ? [SectionDocument, SectionNode, RefNode, SignatureNode, SectionUpkeep] : []),
    // The empty last line the editor adds by itself would stand outside the sections, so it is not added after one.
    StarterKit.configure({ heading: { levels: [1, 2, 3] }, ...(sections ? { document: false, trailingNode: { notAfter: [SectionNode.name] } } : {}) }),
    TextAlign.configure({ types: ["heading", "paragraph"] }),
    Table.configure({ resizable: false }),
    TableRow,
    TableHeader,
    TableCell,
    FieldTokenHighlight,
  ];
}
