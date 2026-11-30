// The small tree Score's Markdown answers are parsed into. Only what the Ask Score window shows is modelled; anything
// else (raw HTML, images, setext headings) stays ordinary text, so the renderer never has to trust the input.
export type MdInline =
  | { type: "text"; text: string }
  | { type: "br" }
  | { type: "code"; text: string }
  | { type: "strong" | "em"; children: MdInline[] }
  | { type: "link"; href: string; children: MdInline[] };

export type MdAlign = "left" | "center" | "right" | null;

export interface MdListItem {
  content: MdInline[];
  /** Nested lists under this item (at most three levels in all). */
  children: MdList[];
}

export interface MdList {
  type: "list";
  ordered: boolean;
  start: number;
  items: MdListItem[];
}

export type MdBlock =
  | { type: "heading"; level: 1 | 2 | 3 | 4 | 5 | 6; children: MdInline[] }
  | { type: "paragraph"; children: MdInline[] }
  | { type: "code"; lang: string; text: string }
  | MdList
  | { type: "quote"; children: MdBlock[] }
  | { type: "rule" }
  | { type: "table"; align: MdAlign[]; head: MdInline[][]; rows: MdInline[][][] };
