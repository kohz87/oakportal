"use client";

import { useCallback, useRef, useState } from "react";
import type { Editor } from "@tiptap/react";
import { useDismiss } from "@/components/shell/useDismiss";
import { Icon } from "@/components/ui";
import { OAK_REF, type SectionRepeat } from "@/lib/templates/sections/oak-node-schemas";
import { AGREEMENT_PART_LABELS } from "@/lib/templates/agreement/agreement-part-labels";
import { AGREEMENT_PARTS } from "@/lib/templates/sections/agreement-attrs-schema";
import { sectionLabel } from "@/lib/templates/sections/section-label";
import { insertAgreement } from "./insert-agreement";
import { insertSection } from "./insert-section";
import { insertSignature } from "./insert-signature";
import { pieceRanges } from "./piece-ranges";
import { selectedPiece } from "./selected-piece";

// What a new signature block says, by the list of the section it is put in.
const SIGNS_AS: Partial<Record<SectionRepeat, string>> = { directors: "Director", shareholders: "Shareholder" };

// Insert menu of the template editor: a new section, a signature block, what an agreement fills in an engagement letter, or a reference to one of the sections.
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
