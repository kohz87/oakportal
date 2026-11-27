"use client";

import { useActionState, useEffect, useState } from "react";
import { Button, SelectInput, useToast } from "@/components/ui";
import { stageLabel } from "@/lib/labels/stage-label";
import { COMPANY_STAGES } from "@/server/companies/schemas";
import type { BulkCompanyResult } from "@/server/companies/run-bulk-companies";
import type { ActionState } from "../../_shared/action-result";
import { bulkDoneText } from "../_lib/bulk-done-text";
import { bulkSetStageAction } from "../actions/bulk-set-stage-action";

export interface CompanyBulkStageFormProps {
  ids: string[];
  onDone: () => void;
}

const CHOOSE = "-";
const OPTIONS = [
  { value: CHOOSE, label: "Set stage…", disabled: true },
  ...COMPANY_STAGES.map((stage) => ({ value: stage, label: stageLabel(stage) })),
];

// Bulk bar: move every ticked company to one stage.
export function CompanyBulkStageForm({ ids, onDone }: CompanyBulkStageFormProps) {
  const [state, formAction, pending] = useActionState<ActionState<BulkCompanyResult>, FormData>(bulkSetStageAction, null);
  const [stage, setStage] = useState(CHOOSE);
  const { toast } = useToast();
  useEffect(() => {
    if (state?.ok) {
      toast(bulkDoneText("Updated stage of", state));
      onDone();
    }
  }, [state, toast, onDone]);
  return (
    <form action={formAction} className="acts">
      {ids.map((id) => (
        <input key={id} type="hidden" name="ids" value={id} />
      ))}
      <SelectInput
        name="stage"
        aria-label="Stage for the selected companies"
        options={OPTIONS}
        value={stage}
        onChange={(event) => setStage(event.target.value)}
      />
      <Button type="submit" disabled={pending || stage === CHOOSE}>
        Set stage
      </Button>
      {state && !state.ok ? <span className="form-error" role="alert">{state.error}</span> : null}
    </form>
  );
}
