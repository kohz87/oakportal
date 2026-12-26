"use client";

import type { Editor } from "@tiptap/react";
import { FIELD_LOOK } from "@/lib/templates/field-look/field-look-types";
import type { SectionRepeat } from "@/lib/templates/sections/oak-node-schemas";
import { dateNodes } from "./date-nodes";
import { paragraphNode } from "./paragraph-node";
import { PlaceholderMenu } from "./PlaceholderMenu";
import { textNode } from "./text-node";

// Puts a field, a date in the look that was picked, or a list that repeats, in the text as the token the renderer fills in. repeat: the list of people of the section the cursor is in.
export function InsertFieldMenu({ editor, repeat }: { editor: Editor; repeat?: SectionRepeat | null }) {
  return (
    <PlaceholderMenu
      repeat={repeat}
      onPickField={(entry) => editor.chain().focus().insertContent(textNode("{{" + entry.key + "}}")).run()}
      onPickDate={(key, look) => editor.chain().focus().insertContent(dateNodes(key, look)).unsetMark(FIELD_LOOK).run()}
      onPickRepeat={(block) =>
        editor
          .chain()
          .focus()
          .insertContent([paragraphNode("{{#each " + block.list + " as " + block.alias + "}}"), ...block.fields.map((field) => paragraphNode("{{" + field.key + "}}")), paragraphNode("{{/each}}")])
          .run()
      }
    />
  );
}
