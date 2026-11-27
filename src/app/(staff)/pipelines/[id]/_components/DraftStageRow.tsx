"use client";

import { useState, useTransition } from "react";
import { Button, Pill } from "@/components/ui";
import type { ActionResult } from "../../../_shared/action-result";
import { moveStageAction } from "../../actions/move-stage-action";
import { removeStageAction } from "../../actions/remove-stage-action";
import type { DraftRow } from "../_lib/to-draft-rows";
import { RemoveStageButton } from "./RemoveStageButton";
import { StageDialog } from "./StageDialog";

export interface DraftStageRowProps {
  row: DraftRow;
  versionId: string;
  orderedIds: string[];
  index: number;
}

// One stage of the draft with move, edit and remove. Each change saves straight away.
export function DraftStageRow({ row, versionId, orderedIds, index }: DraftStageRowProps) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const last = orderedIds.length - 1;

  function report(result: ActionResult) {
    setError(result.ok ? null : result.error);
  }

  function move(step: number) {
    const target = index + step;
    const current = orderedIds[index];
    const other = orderedIds[target];
    if (current === undefined || other === undefined) return;
    const next = orderedIds.slice();
    next[index] = other;
    next[target] = current;
    const formData = new FormData();
    formData.set("versionId", versionId);
    formData.set("stageIds", JSON.stringify(next));
    start(async () => report(await moveStageAction(null, formData)));
  }

  function remove() {
    const formData = new FormData();
    formData.set("stageId", row.id);
    start(async () => report(await removeStageAction(null, formData)));
  }

  const parts: string[] = [];
  if (!row.isRequired) parts.push("Optional");
  parts.push(row.limitDays ? "Limit " + String(row.limitDays) + " days" : "Set the time limit");
  if (row.branchText) parts.push(row.branchText);
  if (row.description) parts.push(row.description);

  return (
    <>
      <div className="li boxed stage-box">
        <span className="stage-id">
          <span className="avatar stage-n">{index + 1}</span>
          <span className="a">
            <b>{row.name}</b>
            <span>{parts.join(" · ")}</span>
          </span>
        </span>
        <span className="acts stage-acts">
          <Pill tone={row.typeTone}>{row.typeLabel}</Pill>
          <Button size="sm" disabled={pending || index === 0} onClick={() => move(-1)}>
            Up
          </Button>
          <Button size="sm" disabled={pending || index === last} onClick={() => move(1)}>
            Down
          </Button>
          <StageDialog versionId={versionId} stage={row} options={row.branchOptions} label="Edit" />
          <RemoveStageButton name={row.name} disabled={pending} onConfirm={remove} />
        </span>
      </div>
      {error ? <p role="alert" className="form-error full">{error}</p> : null}
    </>
  );
}
