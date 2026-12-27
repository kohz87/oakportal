"use client";

import { useCallback, useRef, useState } from "react";
import type { Editor } from "@tiptap/react";
import { useDismiss } from "@/components/shell/useDismiss";
import { Icon } from "@/components/ui";
import { OAK_REF } from "@/lib/templates/sections/oak-node-schemas";
import { AGREEMENT_PART_LABELS } from "@/lib/templates/agreement/agreement-part-labels";
import { AGREEMENT_PARTS } from "@/lib/templates/sections/agreement-attrs-schema";
import { sectionLabel } from "@/lib/templates/sections/section-label";
import { SIGNS_AS } from "@/lib/templates/signatures/signs-as";
import { insertAgreement } from "./insert-agreement";
import { insertSignature } from "./insert-signature";
import { pieceRows } from "./piece-rows";
import { selectedPiece } from "./selected-piece";

// Insert menu of the template editor: a signature block, what an agreement fills in an engagement letter, or a reference to one of the sections.
export function SectionMenu({ editor }: { editor: Editor }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close);
  // A resolution is there once, by its heading: the part under it that repeats has the same number.
  const sections = open ? pieceRows(editor.state.doc).map(([head]) => head.attrs) : [];
  const pick = (action: () => void) => {
    action();
    setOpen(false);
  };
  return (
    <div className="tpl-pop-anchor" ref={ref}>
      <button type="button" className="btn sm" aria-expanded={open} onClick={() => setOpen(!open)}>
        <Icon name="plus" size={15} />
        Insert
      </button>
      {open ? (
        <div className="pop tpl-pop-list" role="menu">
          <button
            type="button"
            role="menuitem"
            onClick={() =>
              pick(() => {
                editor.view.dispatch(insertSignature(editor.state, SIGNS_AS[selectedPiece(editor.state)?.attrs?.repeat ?? "contacts"] ?? ""));
                editor.commands.focus();
              })
            }
          >
            Signature block
          </button>
          <div className="tpl-pop-group">From the agreement</div>
          {AGREEMENT_PARTS.map((part) => (
            <button
              key={part}
              type="button"
              role="menuitem"
              onClick={() =>
                pick(() => {
                  editor.view.dispatch(insertAgreement(editor.state, part));
                  editor.commands.focus();
                })
              }
            >
              {AGREEMENT_PART_LABELS[part]}
            </button>
          ))}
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
