"use client";

import type { Editor } from "@tiptap/react";
import { useToast } from "@/components/ui";
import type { SectionRepeat } from "@/lib/templates/sections/oak-node-schemas";
import { insertSignature } from "./insert-signature";
import { LetterControls } from "./LetterControls";
import { ListButtons } from "./ListButtons";
import { PartialMenu, type PartialOption } from "./PartialMenu";
import { putLink } from "./put-link";
import { ShortToolbar } from "./ShortToolbar";
import { ToolbarButton } from "./ToolbarButton";

// The toolbar of a section of the library. Under More: font, lists, a signature block, another section.
export function LibraryToolbar({ editor, sections, repeat }: { editor: Editor | null; sections: readonly PartialOption[]; repeat?: SectionRepeat | null }) {
  const { toast } = useToast();
  if (!editor) return <div className="tpl-toolbar" aria-hidden="true" />;
  return (
    <ShortToolbar editor={editor} repeat={repeat}>
      <span className="tpl-group">
        <LetterControls editor={editor} />
      </span>
      <ListButtons editor={editor} />
      <span className="tpl-group">
        <ToolbarButton
          label="Signature block"
          onClick={() => {
            editor.view.dispatch(insertSignature(editor.state, ""));
            editor.commands.focus();
          }}
        >
          Signature block
        </ToolbarButton>
        <PartialMenu partials={sections} onPick={(one) => {
            const where = putLink(editor, one);
            if (where) toast(where, { key: "library-section" });
          }} />
      </span>
    </ShortToolbar>
  );
}
