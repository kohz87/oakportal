"use client";

import { useState, useTransition } from "react";
import type { Editor } from "@tiptap/react";
import { pieceRanges } from "@/components/editor/piece-ranges";
import { replacePieceContent } from "@/components/editor/replace-piece-content";
import { Button } from "@/components/ui";
import { expandClauses } from "@/lib/templates/expand-clauses";
import { sectionClause } from "@/lib/templates/sections/section-clause";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { getClauseWordingAction } from "../actions/get-clause-wording-action";

export interface ClauseNoteProps {
  editor: Editor;
  sectionId: string;
  /** The clause's reference name, and the name people see. */
  clause: string;
  label: string;
}

// Shown for a section that is a standard clause: what that means, and Make my own copy, which puts the clause's wording in the section. Like
// any edit it is saved with the template and can be undone.
export function ClauseNote({ editor, sectionId, clause, label }: ClauseNoteProps) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const copy = () => {
    setError(null);
    start(async () => {
      try {
        const result = await getClauseWordingAction(clause);
        if ("error" in result) return setError(result.error);
        // The person may have typed on, moved the section or removed it while the wording was on its way.
        const piece = pieceRanges(editor.state.doc).find((one) => one.attrs?.id === sectionId);
        const node = piece && (editor.state.doc.nodeAt(piece.from)!.toJSON() as TiptapNode);
        if (!piece || !node || sectionClause(node) !== clause) return;
        editor.view.dispatch(replacePieceContent(editor.state, piece, expandClauses(node.content ?? [], new Map([[clause, result.doc]]))));
      } catch {
        setError("The clause could not be copied. Reload the page and try again.");
      }
    });
  };
  return (
    <>
      <p className="foot-note">
        This is the standard clause “{label}”. It changes in every template that uses it. With your own copy, only this template changes.
      </p>
      {error ? <p role="alert" className="form-error">{error}</p> : null}
      <div className="acts">
        <Button disabled={pending} onClick={copy}>
          Make my own copy
        </Button>
      </div>
    </>
  );
}
