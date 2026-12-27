// Minimal shape of tiptap (ProseMirror) JSON as stored in contentJson.
export type TiptapMark = {
  type: string;
  attrs?: Record<string, unknown>;
};

export type TiptapNode = {
  type: string;
  attrs?: Record<string, unknown>;
  content?: TiptapNode[];
  marks?: TiptapMark[];
  text?: string;
  // Where the node stands in the editor. Only in the copy the sheets on the screen are measured from (sheets/), never in what is stored.
  at?: number;
};
