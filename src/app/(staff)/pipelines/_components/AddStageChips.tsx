"use client";

import { useState, useTransition } from "react";
import { addStageChipAction } from "../actions/add-stage-chip-action";
import { STAGE_TYPE_OPTIONS } from "../_lib/stage-type-labels";

// The "Add a stage" chips (mockup): one click adds a stage of that type to the end of the draft. They are off while no draft is open.
export function AddStageChips({ pipelineId, hasDraft }: { pipelineId: string; hasDraft: boolean }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function add(actionType: string) {
    const formData = new FormData();
    formData.set("pipelineId", pipelineId);
    formData.set("actionType", actionType);
    start(async () => {
      const result = await addStageChipAction(null, formData);
      setError(result.ok ? null : result.error);
    });
  }

  return (
    <>
      <div className="chips">
        {STAGE_TYPE_OPTIONS.map((option) => (
          <button key={option.value} type="button" className="chip chip-tone" data-tone={option.tone} disabled={pending || !hasDraft} title={hasDraft ? undefined : "Open a draft first"} onClick={() => add(option.value)}>
            {option.label}
          </button>
        ))}
      </div>
      {error ? <p role="alert" className="form-error full">{error}</p> : null}
    </>
  );
}
