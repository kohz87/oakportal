"use client";

import { useState, useTransition } from "react";
import { useToast } from "@/components/ui";
import { setCompanyStageAction } from "../actions/set-company-stage-action";
import { STRONG_STAGE_CHANGES } from "./stage-change-notes";
import { STAGE_STEPS } from "./stage-steps";
import { stageMoveForm } from "./stage-move-form";
import { stageUndoText } from "./stage-undo-text";

// The stage change behind the Client stage fact. A pick never moves the company by itself: it waits for confirm().
// After the move a toast offers Undo, which puts the previous stage back (only while the company is still in the stage this change set).
export function useStageChange(companyId: string, stage: string) {
  const { toast } = useToast();
  const [target, setTarget] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const labelOf = (value: string): string => STAGE_STEPS.find((step) => step.value === value)?.label ?? value;
  const toastKey = "company-stage-" + companyId;

  async function move(to: string, expected: string): Promise<string | null> {
    const result = await setCompanyStageAction(null, stageMoveForm(companyId, to, expected));
    return result.ok ? null : result.error;
  }

  function undo(previous: string, from: string) {
    startTransition(async () => {
      const failure = await move(previous, from);
      toast(stageUndoText(failure, labelOf(previous), labelOf(from)), { key: toastKey });
    });
  }

  function pick(to: string) {
    if (to === stage) return;
    setError(null);
    setTarget(to);
  }

  function cancel() {
    setTarget(null);
  }

  function confirm() {
    if (!target) return;
    const next = target;
    const previous = stage;
    setError(null);
    startTransition(async () => {
      const failure = await move(next, previous);
      if (failure) {
        setError(failure);
        return;
      }
      setTarget(null);
      toast("Stage changed to " + labelOf(next), { key: toastKey, action: { label: "Undo", onClick: () => undo(previous, next) } });
    });
  }

  return {
    target,
    pick,
    cancel,
    confirm,
    pending,
    error,
    strong: target !== null && STRONG_STAGE_CHANGES.includes(target),
    labelOf,
  };
}
