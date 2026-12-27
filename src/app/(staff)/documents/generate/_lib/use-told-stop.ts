import { useState } from "react";
import { batchDraftKey } from "./batch-draft-key";
import type { BatchStop } from "./batch-stop";
import type { WizardState } from "./wizard-types";

type Told = BatchStop & { of: string; isSettled?: () => boolean };

// What the last press of Generate was answered with. It is about the batch as it was then, at the step it was pressed: once an answer, a word, a company or the step is another, or what it is about is settled
// (isSettled), it is gone for good, so it never outlives its cause (docs/INVARIANTS.md).
// A look at the document it leads to is no such change.
export function useToldStop(state: WizardState, latest: () => WizardState): { told: BatchStop | null; tell: (stop: BatchStop | null, isSettled?: () => boolean) => void } {
  const [told, setTold] = useState<Told | null>(null);
  const isOver = told !== null && (told.of !== batchDraftKey({ ...state, seen: {} }) || told.isSettled?.() === true);
  if (isOver) setTold(null);
  return { told: isOver ? null : told, tell: (stop, isSettled) => setTold(stop && { ...stop, of: batchDraftKey({ ...latest(), seen: {} }), isSettled }) };
}
