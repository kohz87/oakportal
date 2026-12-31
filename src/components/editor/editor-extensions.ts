import { TabNode } from "./tab-node";
import { Table, TableCell, TableHeader, TableRow } from "@tiptap/extension-table";
import { Image } from "@tiptap/extension-image";
import { TextAlign } from "@tiptap/extension-text-align";
import { Color, TextStyle } from "@tiptap/extension-text-style";
import { AgreementNode } from "./agreement-node";
import { BlockLookAttribute } from "./block-look-attribute";
import { CutTableUpkeep } from "./cut-table-upkeep";
import { FieldLookMark } from "./field-look-mark";
import { FieldTokenHighlight } from "./field-token-highlight";
import { FieldNode } from "./field-node";
import { IndentKeys } from "./indent-keys";
import { InsertMarker } from "./fields/insert-marker";
import { KeptLayout } from "./kept-layout";
import { LibraryDocument } from "./library-document";
import { LiveDocumentNode } from "./live-document-node";
import { LiveSignatureNode } from "./live-signature-node";
import { LiveUpkeep, type LiveUpkeepOptions } from "./live-upkeep";
import { NumberMark } from "./number-mark";
import { RefNode } from "./ref-node";
import { SectionDocument } from "./section-document";
import { SectionNode } from "./section-node";
import { SectionNumber } from "./section-number";
import { SheetRooms } from "./sheets/sheet-rooms";
import { SectionUpkeep, type SectionUpkeepOptions } from "./section-upkeep";
import { SignatureNode } from "./signature-node";
import { TextInk } from "./text-ink";
import { TextLetter } from "./text-letter";
import { WholeFields } from "./whole-fields";
import StarterKit from "@tiptap/starter-kit";

// The editor's nodes and marks. Everything a template can produce is rendered by src/lib/templates/render-node.ts. Document mode (a
// generated document's finished text) also keeps pictures, text colour, page breaks and clause numbers: what the server's HTML cleaner keeps. The template
// editor has sections, references to them and signature blocks; a section of the library (librarySection) has only signature blocks, because it is itself placed inside a section. live is a made
// document whose fields and sections still work: it has the pictures and colours too, and its braces are only text.
// A template keeps the few colours a Word file gave it. Fonts, sizes, spacing and lines work in every editor, and a field can say how it prints wherever there are fields; follows is false for a text from before there were any (letter-rule.ts).
export function buildEditorExtensions({ documentMode = false, sections = false, librarySection = false, live, follows = true }: { documentMode?: boolean; sections?: boolean | SectionUpkeepOptions; librarySection?: boolean; live?: LiveUpkeepOptions; follows?: boolean } = {}) {
  return [
    ...(documentMode || live ? [Image.configure({ inline: true, allowBase64: true }), Color] : [TextInk]),
    TextStyle,
    TextLetter.configure({ follows }),
    BlockLookAttribute,
    IndentKeys,
    CutTableUpkeep,
    TabNode,
    ...(documentMode ? [KeptLayout, NumberMark] : [FieldLookMark]),
    ...(sections ? [SectionDocument, SectionNode, RefNode, SignatureNode, AgreementNode, typeof sections === "object" ? SectionUpkeep.configure(sections) : SectionUpkeep] : []),
    ...(librarySection ? [LibraryDocument, SignatureNode, SectionNumber] : []),
    ...(live ? [LiveDocumentNode, SectionNode, RefNode, FieldNode, LiveSignatureNode, AgreementNode, LiveUpkeep.configure(live)] : []),
    // The empty last line the editor adds by itself would stand outside the sections, so it is not added after one, and never in a live document,
    // where it would look like an edit.
    StarterKit.configure({ heading: { levels: [1, 2, 3] }, ...(librarySection ? { document: false } : {}), ...(sections ? { document: false, trailingNode: { notAfter: [SectionNode.name] } } : {}), ...(live ? { document: false, trailingNode: false } : {}) }),
    TextAlign.configure({ types: ["heading", "paragraph"] }),
    Table.configure({ resizable: false }),
    TableRow,
    TableHeader,
    TableCell,
    ...(live ? [] : [FieldTokenHighlight, InsertMarker]),
    WholeFields,
    SheetRooms.configure({ follows }),
  ];
}
