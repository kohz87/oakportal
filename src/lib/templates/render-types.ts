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
};

export type ExpandedBlock = {
  node: TiptapNode;
  scope: TemplateScope;
};
