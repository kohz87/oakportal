"use client";

// The undo and redo lists of step 3. One finished edit is one step; a drag counts as one step too, because touch
// remembers the list from before the drag started.
import { useRef, useState } from "react";
import { EMPTY_FIELD_HISTORY, type FieldHistory } from "../_lib/field-history";
import { recordFieldEdit } from "../_lib/record-field-edit";
import { redoFieldEdit } from "../_lib/redo-field-edit";
import { undoFieldEdit } from "../_lib/undo-field-edit";
import type { WizardField } from "../_lib/wizard-types";

export interface FieldHistoryControls {
  canUndo: boolean;
  canRedo: boolean;
  touch: (current: WizardField[]) => void;
  commit: (current: WizardField[], next: WizardField[]) => void;
  undo: (current: WizardField[]) => WizardField[] | null;
  redo: (current: WizardField[]) => WizardField[] | null;
  reset: () => void;
}

export function useFieldHistory(): FieldHistoryControls {
  const [history, setHistory] = useState<FieldHistory>(EMPTY_FIELD_HISTORY);
  // Read by the handlers, so two edits in a row never see a stale list.
  const mirror = useRef<FieldHistory>(EMPTY_FIELD_HISTORY);
  const touched = useRef<WizardField[] | null>(null);

  const apply = (next: FieldHistory) => {
    mirror.current = next;
    setHistory(next);
  };

  return {
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    touch: (current) => {
      if (touched.current === null) touched.current = [...current];
    },
    commit: (current, next) => {
      apply(recordFieldEdit(mirror.current, touched.current ?? current, next));
      touched.current = null;
    },
    undo: (current) => {
      touched.current = null;
      const step = undoFieldEdit(mirror.current, current);
      if (!step) return null;
      apply(step.history);
      return step.fields;
    },
    redo: (current) => {
      touched.current = null;
      const step = redoFieldEdit(mirror.current, current);
      if (!step) return null;
      apply(step.history);
      return step.fields;
    },
    reset: () => {
      touched.current = null;
      apply(EMPTY_FIELD_HISTORY);
    },
  };
}
