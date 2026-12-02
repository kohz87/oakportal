"use client";

import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";

import { Button, Field, TextInput } from "@/components/ui";
import { FieldMessages } from "@/app/(staff)/_shared/FieldMessages";
import { startOakcloudImportAction } from "../actions/start-oakcloud-import-action";
import type { BackupActionState } from "../../_lib/backup-action-state";

const INITIAL: BackupActionState = {};

// The real import. Enabled only when the server reports no blocker; the server checks the same rule again.
export function ImportNowForm({ importId, blockedReason, overwriteText }: { importId: string; blockedReason: string | null; overwriteText: string | null }) {
  const { state, blocked, formProps } = useKeptForm(startOakcloudImportAction, INITIAL);
  return (
    <form {...formProps} className="stack">
      <input type="hidden" name="importId" value={importId} />
      <Field label="Backup password">
        <TextInput name="password" type="password" autoComplete="off" required disabled={blockedReason !== null} aria-invalid={state.error ? true : undefined} />
        <FieldMessages name="password" messages={state.error ? [state.error] : undefined} />
      </Field>
      <Field label="Type IMPORT to confirm">
        <TextInput name="confirmation" autoComplete="off" placeholder="IMPORT" required disabled={blockedReason !== null} />
      </Field>
      {overwriteText ? <p role="status" className="notice">{overwriteText}</p> : null}
      {blockedReason ? <p className="s">{blockedReason}</p> : null}
      <div className="acts">
        <Button type="submit" variant="primary" disabled={blocked || blockedReason !== null}>Import now</Button>
        {state.message ? <span className="s" role="status">{state.message}</span> : null}
      </div>
    </form>
  );
}
