"use client";

import { useState, useTransition } from "react";
import { Chip, ConfirmDialog, useToast } from "@/components/ui";
import { setCompanyStageAction } from "../actions/set-company-stage-action";
import { STAGE_CHANGE_NOTES, STRONG_STAGE_CHANGES } from "./stage-change-notes";
import { STAGE_STEPS } from "./stage-steps";

export interface StageChipsProps {
  companyId: string;
  stage: string;
}

// Stage chips. A chip never moves the company by itself: it opens a confirmation that names the current and the new stage.
// After the move a toast offers Undo, which puts the previous stage back.
export function StageChips({ companyId, stage }: StageChipsProps) {
  const { toast } = useToast();
  const [target, setTarget] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const current = STAGE_STEPS.findIndex((step) => step.value === stage);
  const labelOf = (value: string): string => STAGE_STEPS.find((step) => step.value === value)?.label ?? value;

  const toastKey = "company-stage-" + companyId;

  async function move(to: string, expected: string): Promise<string | null> {
    const formData = new FormData();
    formData.set("companyId", companyId);
    formData.set("stage", to);
    formData.set("expectedStage", expected);
    const result = await setCompanyStageAction(null, formData);
    return result.ok ? null : result.error;
  }

  function undo(previous: string, from: string) {
    startTransition(async () => {
      // Undo only works while the company is still in the stage this change set; a newer change by someone else is kept.
      const failure = await move(previous, from);
      toast(failure ?? "Stage changed back to " + labelOf(previous) + " (from " + labelOf(from) + ")", { key: toastKey });
    });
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

  const strong = target !== null && STRONG_STAGE_CHANGES.includes(target);
  return (
    <div className="stack">
      <p className="foot-note">
        Current stage: <b>{current >= 0 ? STAGE_STEPS[current]?.label : "Not set"}</b>
      </p>
      <div className="chips" role="group" aria-label="Lifecycle stage">
        {STAGE_STEPS.map((step, index) => (
          <Chip
            key={step.value}
            selected={index === current}
            aria-current={index === current ? "step" : undefined}
            disabled={pending}
            title={index === current ? "Current stage" : "Move to " + step.label}
            onClick={() => {
              if (index === current) return;
              setError(null);
              setTarget(step.value);
            }}
          >
            {index < current ? "✓ " : ""}
            {step.label}
          </Chip>
        ))}
      </div>
      <ConfirmDialog
        open={target !== null}
        title={target ? "Change stage to " + labelOf(target) + "?" : "Change stage"}
        confirmLabel={target ? "Change to " + labelOf(target) : "Change"}
        danger={strong}
        pending={pending}
        error={error}
        onConfirm={confirm}
        onCancel={() => setTarget(null)}
      >
        <p>
          The stage changes from <b>{labelOf(stage)}</b> to <b>{target ? labelOf(target) : ""}</b>.
        </p>
        <p className="foot-note">{target ? STAGE_CHANGE_NOTES[target] : ""}</p>
      </ConfirmDialog>
    </div>
  );
}
