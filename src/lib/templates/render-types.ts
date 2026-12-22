import type { DocumentNumbers } from "./numbering/numbering-types";
import type { SignPlace } from "./signatures/sign-mark";
import type { TiptapNode } from "./tiptap-types";

// Values for tokens. aliases hold the current item inside a repeat block.
export type TemplateScope = {
  data: Record<string, unknown>;
  aliases: Record<string, unknown>;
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
  // Whom each signature block is for, by the block itself. Empty in source mode, and where the text is no document of its own.
  signatures: ReadonlyMap<TiptapNode, SignPlace>;
};

export type ExpandedBlock = {
  node: TiptapNode;
  scope: TemplateScope;
};
