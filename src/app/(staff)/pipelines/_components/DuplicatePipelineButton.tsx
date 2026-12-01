"use client";

import { useContext } from "react";
import { ToastContext } from "@/components/ui/ToastContext";
import { ConfirmActionButton } from "../../_shared/ConfirmActionButton";
import type { ActionState } from "../../_shared/action-result";
import { duplicatePipelineAction } from "../actions/duplicate-pipeline-action";

export interface DuplicatePipelineButtonProps {
  pipelineId: string;
  name: string;
  /** Shown as a row in the card's More menu instead of a page-head button. */
  inMenu?: boolean;
}

// Duplicate for one named pipeline: asks first, then a "Copy created" toast. The page-head button names its pipeline.
export function DuplicatePipelineButton({ pipelineId, name, inMenu = false }: DuplicatePipelineButtonProps) {
  const toasts = useContext(ToastContext);
  return (
    <ConfirmActionButton
      label={inMenu ? "Duplicate" : "Duplicate \"" + name + "\""}
      action={async (state: ActionState, formData: FormData) => {
        const result = await duplicatePipelineAction(state, formData);
        if (result.ok) toasts?.toast("Copy created");
        return result;
      }}
      fields={{ pipelineId }}
      title={"Duplicate \"" + name + "\"?"}
      confirmLabel="Duplicate"
      inMoreMenu={inMenu}
    >
      <p>This makes a copy called {"\"" + name + " (copy)\""} with the same stages and settings. The copy starts as an unpublished draft.</p>
    </ConfirmActionButton>
  );
}
