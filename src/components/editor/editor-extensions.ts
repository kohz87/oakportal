import { Table, TableCell, TableHeader, TableRow } from "@tiptap/extension-table";
import { Image } from "@tiptap/extension-image";
import { TextAlign } from "@tiptap/extension-text-align";
import { Color, FontSize, TextStyle } from "@tiptap/extension-text-style";
import { AgreementNode } from "./agreement-node";
import { FieldTokenHighlight } from "./field-token-highlight";
import { FieldNode } from "./field-node";
import { KeptLayout } from "./kept-layout";
import { LiveDocumentNode } from "./live-document-node";
import { LiveSignatureNode } from "./live-signature-node";
import { LiveUpkeep, type LiveUpkeepOptions } from "./live-upkeep";
import { NumberMark } from "./number-mark";
import { RefNode } from "./ref-node";
import { SectionDocument } from "./section-document";
import { SectionNode } from "./section-node";
import { SectionUpkeep } from "./section-upkeep";
import { SignatureNode } from "./signature-node";
import StarterKit from "@tiptap/starter-kit";

// The editor's nodes and marks. Everything a template can produce is rendered by src/lib/templates/render-node.ts. Document mode (a
// generated document's finished text) also keeps pictures, text colour, font size, page breaks and clause numbers: what the server's HTML cleaner keeps. The template
// editor has sections, references to them and signature blocks; a partial has none, because it is itself placed inside a section. live is a made
// document whose fields and sections still work: it has the pictures, colours and sizes too, and its braces are only text.
export function buildEditorExtensions({ documentMode = false, sections = false, live }: { documentMode?: boolean; sections?: boolean; live?: LiveUpkeepOptions } = {}) {
  return [
    ...(documentMode || live ? [Image.configure({ inline: true, allowBase64: true }), TextStyle, Color, FontSize] : []),
    ...(documentMode ? [KeptLayout, NumberMark] : []),
    ...(sections ? [SectionDocument, SectionNode, RefNode, SignatureNode, AgreementNode, SectionUpkeep] : []),
    ...(live ? [LiveDocumentNode, SectionNode, RefNode, FieldNode, LiveSignatureNode, AgreementNode, LiveUpkeep.configure(live)] : []),
    // The empty last line the editor adds by itself would stand outside the sections, so it is not added after one, and never in a live document,
    // where it would look like an edit.
    StarterKit.configure({ heading: { levels: [1, 2, 3] }, ...(sections ? { document: false, trailingNode: { notAfter: [SectionNode.name] } } : {}), ...(live ? { document: false, trailingNode: false } : {}) }),
    TextAlign.configure({ types: ["heading", "paragraph"] }),
    Table.configure({ resizable: false }),
    TableRow,
    TableHeader,
    TableCell,
    ...(live ? [] : [FieldTokenHighlight]),
  ];
}
