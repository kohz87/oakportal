"use client";

import { ConfirmDialog } from "@/components/ui";
import { ValueMenu } from "@/components/ui/ValueMenu";
import { STAGE_CHANGE_NOTES } from "./stage-change-notes";
import { STAGE_STEPS } from "./stage-steps";
import { useStageChange } from "./use-stage-change";

export interface StageFactProps {
  companyId: string;
  stage: string;
  /** false when the person may not change the stage: the value is shown as plain text. */
  canChange: boolean;
}

// The Client stage fact. Picking another stage opens a confirmation that names both stages; the change itself goes through setCompanyStageAction.
export function StageFact({ companyId, stage, canChange }: StageFactProps) {
  const change = useStageChange(companyId, stage);
  const known = STAGE_STEPS.some((step) => step.value === stage);
  const value = known ? change.labelOf(stage) : "Not set";
  if (!canChange) return <b>{value}</b>;
  const target = change.target;
  return (
    <>
      <ValueMenu
        label="Change client stage"
        value={value}
        items={STAGE_STEPS.map((step) => ({ value: step.value, label: step.label, current: step.value === stage }))}
        onPick={change.pick}
        disabled={change.pending}
      />
      <ConfirmDialog
        open={target !== null}
        title={target ? "Change stage to " + change.labelOf(target) + "?" : "Change stage"}
        confirmLabel={target ? "Change to " + change.labelOf(target) : "Change"}
        danger={change.strong}
        pending={change.pending}
        error={change.error}
        onConfirm={change.confirm}
        onCancel={change.cancel}
      >
        <p>
          The stage changes from <b>{value}</b> to <b>{target ? change.labelOf(target) : ""}</b>.
        </p>
        <p className="foot-note">{target ? STAGE_CHANGE_NOTES[target] : ""}</p>
      </ConfirmDialog>
    </>
  );
}
