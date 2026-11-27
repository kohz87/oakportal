"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui";
import { pickStagedOakbackupAction } from "../actions/pick-staged-oakbackup-action";
import type { BackupActionState } from "../../_lib/backup-action-state";

const INITIAL: BackupActionState = {};

// Adds one file from the imports folder as a new import.
export function PickStagedFileButton({ name }: { name: string }) {
  const [state, formAction, pending] = useActionState(pickStagedOakbackupAction, INITIAL);
  return (
    <form action={formAction} className="acts">
      <input type="hidden" name="name" value={name} />
      <Button type="submit" disabled={pending}>Use this file</Button>
      {state.error ? <span role="alert" className="notice">{state.error}</span> : null}
    </form>
  );
}
