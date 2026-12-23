"use client";

import { useState } from "react";
import type { Editor } from "@tiptap/react";
import type { PartialOption } from "@/components/editor/PartialMenu";
import { insertSection } from "@/components/editor/insert-section";
import { pieceRanges, type PieceRange } from "@/components/editor/piece-ranges";
import { putCursorIn } from "@/components/editor/put-cursor-in";
import { selectedAgreement } from "@/components/editor/selected-agreement";
import { selectedPiece } from "@/components/editor/selected-piece";
import { selectedSignature } from "@/components/editor/selected-signature";
import { Button, Card } from "@/components/ui";
import { cx } from "@/components/ui/cx";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { describeSectionUse } from "@/lib/templates/sections/describe-section-use";
import { ruleFieldLabel } from "@/lib/templates/sections/rule-field-label";
import { sectionClause } from "@/lib/templates/sections/section-clause";
import { sectionLabel } from "@/lib/templates/sections/section-label";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { AgreementSettings } from "./AgreementSettings";
import { SectionSettings } from "./SectionSettings";
import { SignatureSettings } from "./SignatureSettings";
import { SplitByHeadings } from "./SplitByHeadings";

export interface SectionListProps {
  editor: Editor;
  specs: readonly FieldSpec[];
  /** The standard clauses, for the name of one a section consists of. */
  partials: readonly PartialOption[];
}

// The sections of a template beside its text. The one the cursor is in is chosen; choosing another puts the cursor there, scrolls to it and
// shows its settings below.
export function SectionList({ editor, specs, partials }: SectionListProps) {
  // A template without sections has nothing to choose until its first one is made.
  const pieces = pieceRanges(editor.state.doc);
  const sectioned = pieces.some((piece) => piece.attrs);
  const chosen = selectedPiece(editor.state);
  const at = pieces.findIndex((piece) => piece.from === chosen?.from);
  const signature = selectedSignature(editor.state);
  const agreement = selectedAgreement(editor.state);
  const [added, setAdded] = useState(0);
  const choose = (piece: PieceRange) => {
    editor.view.dispatch(putCursorIn(editor.state.tr, piece.from));
    const shown = editor.view.nodeDOM(piece.from);
    if (shown instanceof Element) shown.scrollIntoView({ block: "nearest" });
  };
  const add = () => {
    editor.view.dispatch(insertSection(editor.state));
    setAdded(added + 1);
  };
  const describe = (piece: PieceRange) => {
    if (!piece.attrs) return "Always there";
    const node = editor.state.doc.nodeAt(piece.from)?.toJSON() as TiptapNode;
    return describeSectionUse(piece.attrs, ruleFieldLabel) + (sectionClause(node) ? " · standard clause" : "");
  };
  return (
    <>
      <Card
        title="Sections"
        subtitle={sectioned ? "Pick one to change how it is used." : "This template is one piece, and all of it is always there. Sections let you leave parts out of a document."}
      >
        {sectioned ? (
          <div className="tpl-sec-list">
            {pieces.map((piece, index) => (
              <button key={piece.attrs?.id ?? "loose-" + piece.from} type="button" className={cx("tpl-sec-pick", index === at && "on")} aria-pressed={index === at} onClick={() => choose(piece)}>
                {piece.attrs ? sectionLabel(piece.attrs.title) : "Text outside the sections"}
                <span className="tpl-sec-use">{describe(piece)}</span>
              </button>
            ))}
          </div>
        ) : null}
        <div className="acts">
          {sectioned ? null : <SplitByHeadings editor={editor} />}
          <Button onClick={add}>Add section</Button>
        </div>
        <span className="sr-only" role="status">
          {added > 0 ? "Section added." : ""}
        </span>
      </Card>
      {signature ? <SignatureSettings key={signature.at} editor={editor} signature={signature} /> : null}
      {agreement ? <AgreementSettings key={agreement.at} editor={editor} agreement={agreement} /> : null}
      {sectioned && chosen ? <SectionSettings editor={editor} piece={chosen} first={at === 0} last={at === pieces.length - 1} specs={specs} partials={partials} /> : null}
    </>
  );
}
