import type { Editor } from "@tiptap/react";
import type { HeadingValue } from "./heading-value";

// Applies a paragraph style to the cursor's block.
export function setHeading(editor: Editor, value: HeadingValue): void {
  const chain = editor.chain().focus();
  if (value === "p") chain.setParagraph().run();
  else chain.setHeading({ level: Number(value.slice(1)) as 1 | 2 | 3 }).run();
}
