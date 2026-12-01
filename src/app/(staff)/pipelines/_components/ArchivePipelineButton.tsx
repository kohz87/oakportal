"use client";

import { useContext } from "react";
import { ToastContext } from "@/components/ui/ToastContext";
import { ConfirmActionButton } from "../../_shared/ConfirmActionButton";
import type { ActionState } from "../../_shared/action-result";
import { archivePipelineAction } from "../actions/archive-pipeline-action";

export interface ArchivePipelineButtonProps {
  pipelineId: string;
  name: string;
  /** Shown as a row in the card's More menu. */
  inMenu?: boolean;
}

// Archive for one named pipeline: asks first, then an "Archived" toast. Tasks already on the pipeline keep working.
export function ArchivePipelineButton({ pipelineId, name, inMenu = false }: ArchivePipelineButtonProps) {
  const toasts = useContext(ToastContext);
  return (
    <ConfirmActionButton
      label="Archive"
      action={async (state: ActionState, formData: FormData) => {
        const result = await archivePipelineAction(state, formData);
        if (result.ok) toasts?.toast("Pipeline archived");
        return result;
      }}
      fields={{ pipelineId }}
      title={"Archive \"" + name + "\"?"}
      confirmLabel="Archive"
      inMoreMenu={inMenu}
    >
      <p>It will no longer be offered when starting new tasks. Tasks already on it keep working, and you can unarchive it later from the archived list.</p>
    </ConfirmActionButton>
  );
}
