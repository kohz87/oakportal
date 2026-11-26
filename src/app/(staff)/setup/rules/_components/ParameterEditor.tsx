"use client";

import { Button } from "@/components/ui";
import type { ParameterDraft } from "../_lib/parameter-draft";
import { ParameterRow } from "./ParameterRow";

export interface ParameterEditorProps {
  items: ParameterDraft[];
  onAdd: () => void;
  onUpdate: (index: number, next: ParameterDraft) => void;
  onRemove: (index: number) => void;
  errorsFor: (index: number) => string[];
}

// The parameter list of the draft, with an add button.
export function ParameterEditor({ items, onAdd, onUpdate, onRemove, errorsFor }: ParameterEditorProps) {
  return (
    <div className="stack">
      {items.length === 0 ? <p className="foot-note">No parameters.</p> : null}
      {items.map((item, index) => (
        <ParameterRow
          key={index}
          value={item}
          errors={errorsFor(index)}
          onChange={(next) => onUpdate(index, next)}
          onRemove={() => onRemove(index)}
        />
      ))}
      <div className="acts">
        <Button size="sm" icon="plus" onClick={onAdd}>Add parameter</Button>
      </div>
    </div>
  );
}
