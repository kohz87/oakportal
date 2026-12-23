import type { ListMark } from "@/lib/templates/block-look/block-look-types";

// The bullets Word files use, by the letter that stands for them; those over F000 are places in the fonts Symbol and Wingdings.
const MARKS: Readonly<Record<string, ListMark>> = {
  "•": "disc", "●": "disc", "·": "disc", "∙": "disc", "\uf0b7": "disc", "\uf06c": "disc",
  o: "circle", "◦": "circle", "○": "circle",
  "▪": "square", "■": "square", "\uf0a7": "square", "\uf06e": "square",
  "–": "dash", "-": "dash", "—": "dash",
};

// Our bullet for one of Word's, or null for one we have not.
export function listMarkOf(text: string): ListMark | null {
  return Object.hasOwn(MARKS, text.trim()) ? MARKS[text.trim()]! : null;
}
