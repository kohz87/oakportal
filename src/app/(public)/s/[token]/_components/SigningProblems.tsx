"use client";

import { Button } from "@/components/ui";
import type { FieldProblemNote } from "../_lib/signing-model";

// The answers the server refused, listed under the header. Each one has a Show button that brings its field into view.
export function SigningProblems({ notes, onShow }: { notes: FieldProblemNote[]; onShow(fieldId: string): void }) {
  if (notes.length === 0) return null;
  return (
    <section className="card sgn-problems" aria-label="Answers to fix">
      <p className="foot-note">Check these before you finish.</p>
      <ul>
        {notes.map((note) => (
          <li key={note.fieldId}>
            <p className="form-error full" id={"error-" + note.fieldId}>
              {note.message}
            </p>
            <Button size="sm" onClick={() => onShow(note.fieldId)}>
              Show
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
