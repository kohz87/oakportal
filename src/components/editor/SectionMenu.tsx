"use client";

import { useCallback, useRef, useState } from "react";
import type { Editor } from "@tiptap/react";
import { useDismiss } from "@/components/shell/useDismiss";
import { Icon } from "@/components/ui";
import { OAK_REF } from "@/lib/templates/sections/oak-node-schemas";
import { sectionLabel } from "@/lib/templates/sections/section-label";
import { insertSection } from "./insert-section";
import { pieceRanges } from "./piece-ranges";

// Insert menu of the template editor: a new section, or a reference to one of the sections.
export function SectionMenu({ editor }: { editor: Editor }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close);
  const sections = open ? pieceRanges(editor.state.doc).flatMap((piece) => piece.attrs ?? []) : [];
  const pick = (action: () => void) => {
    action();
    setOpen(false);
  };
  return (
    <div className="tpl-pop-anchor" ref={ref}>
      <button type="button" className="btn sm" aria-expanded={open} onClick={() => setOpen(!open)}>
        <Icon name="plus" size={15} />
        Insert section
      </button>
      {open ? (
        <div className="pop tpl-pop-list" role="menu">
          <button
            type="button"
            role="menuitem"
            onClick={() =>
              pick(() => {
                editor.view.dispatch(insertSection(editor.state));
                editor.commands.focus();
              })
            }
          >
            New section
          </button>
          {sections.length > 0 ? <div className="tpl-pop-group">Reference to</div> : null}
          {sections.map((section) => (
            <button
              key={section.id}
              type="button"
              role="menuitem"
              onClick={() => pick(() => editor.chain().focus().insertContent({ type: OAK_REF, attrs: { sectionId: section.id } }).run())}
            >
              {sectionLabel(section.title)}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
