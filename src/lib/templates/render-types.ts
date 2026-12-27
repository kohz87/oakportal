import type { DocumentNumbers } from "./numbering/numbering-types";
import type { OakDocAgreement } from "./oak-doc/oak-doc-agreement-types";
import type { SignPlace } from "./signatures/sign-mark";
import type { TiptapNode } from "./tiptap-types";

// Values for tokens. aliases hold the current item inside a repeat block.
export type TemplateScope = {
  data: Record<string, unknown>;
  aliases: Record<string, unknown>;
  // Set inside the copy for one entry of a list, in a text where a detail that entry does not have prints nothing (empty-details/).
  emptyDetails?: true;
  // Only in a made document: what a field without a value is called there, which stands in the marker instead of its {{key}}.
  labelOf?: (key: string) => string;
};

// Partial documents by key. Their content is expanded in place when rendering.
export type PartialMap = ReadonlyMap<string, TiptapNode>;

// preview: tokens are filled in and partial and repeat blocks are expanded.
// source: the stored HTML keeps the tokens as written, for saving the template.
export type RenderMode = "preview" | "source";

export type RenderContext = {
  mode: RenderMode;
  partials: PartialMap;
  // The template's sections by id, for references: their names and whether this document has them. Every section counts as on in source mode.
  sections: ReadonlyMap<string, { title: string; on: boolean }>;
  // The numbers of this document, and the blocks that start a new page. Both are empty in source mode.
  numbers: DocumentNumbers;
  pageBreaks: ReadonlySet<TiptapNode>;
  // What each live field of a made document prints, by its node. A template has none: its fields are {{key}} text.
  fields: ReadonlyMap<TiptapNode, FieldText>;
  // Whom each signature block is for, by the block itself. Empty in source mode, and where the text is no document of its own.
  signatures: ReadonlyMap<TiptapNode, SignPlace>;
  // Whether the text being printed follows the rule "now" of letter-rule.ts.
  follows?: boolean;
  // The agreement an engagement letter is made for, which its services, fees and companies come from. Left out for every other document.
  agreement?: OakDocAgreement;
  // A preview: a field without a value stands under its plain name, looking as it prints, not under its code (name-missing-fields.ts).
  namesBlanks?: boolean;
  // What the fields made in the text and in the library's sections are called, for that.
  names?: ReadonlyMap<string, string>;
};

// The printed text of a live field; null when it has no value, and its name is shown in the marker instead.
export type FieldText = { text: string | null; label: string };

export type ExpandedBlock = {
  node: TiptapNode;
  scope: TemplateScope;
  // For a block of a standard clause: whether that clause follows the rule "now" of letter-rule.ts. Others go by the text they stand in.
  follows?: boolean;
};
