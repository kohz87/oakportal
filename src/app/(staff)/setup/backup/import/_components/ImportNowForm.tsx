"use client";

import { useActionState } from "react";
import { Button, Field, TextInput } from "@/components/ui";
import { startOakcloudImportAction } from "../actions/start-oakcloud-import-action";
import type { BackupActionState } from "../../_lib/backup-action-state";

const INITIAL: BackupActionState = {};

// The real import. Enabled only when the server reports no blocker; the server checks the same rule again.
export function ImportNowForm({ importId, blockedReason, overwriteText }: { importId: string; blockedReason: string | null; overwriteText: string | null }) {
  const [state, formAction, pending] = useActionState(startOakcloudImportAction, INITIAL);
  return (
    <form action={formAction} className="stack">
      <input type="hidden" name="importId" value={importId} />
      <Field label="Backup password">
        <TextInput name="password" type="password" autoComplete="off" required disabled={blockedReason !== null} />
      </Field>
      <Field label="Type IMPORT to confirm">
        <TextInput name="confirmation" autoComplete="off" placeholder="IMPORT" required disabled={blockedReason !== null} />
      </Field>
      {overwriteText ? <p role="status" className="notice">{overwriteText}</p> : null}
      {blockedReason ? <p className="s">{blockedReason}</p> : null}
      <div className="acts">
        <Button type="submit" variant="primary" disabled={pending || blockedReason !== null}>Import now</Button>
        {state.message ? <span className="s" role="status">{state.message}</span> : null}
      </div>
      {state.error ? <p role="alert" className="notice">{state.error}</p> : null}
    </form>
  );
}
