import type { Editor } from "@tiptap/react";

export type HeadingValue = "p" | "h1" | "h2" | "h3";

// The paragraph style at the cursor, for the style select.
export function headingValue(editor: Editor): HeadingValue {
  if (editor.isActive("heading", { level: 1 })) return "h1";
  if (editor.isActive("heading", { level: 2 })) return "h2";
  if (editor.isActive("heading", { level: 3 })) return "h3";
  return "p";
}
