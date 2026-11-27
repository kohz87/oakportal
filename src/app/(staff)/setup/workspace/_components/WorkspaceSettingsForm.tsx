"use client";

import { useActionState } from "react";
import { Button, Field, TextArea, TextInput } from "@/components/ui";
import { RemoveLogoButton } from "./RemoveLogoButton";
import type { ActionState } from "../../../_shared/action-result";
import { FieldMessages } from "../../../_shared/FieldMessages";
import { saveWorkspaceAction } from "../actions/save-workspace-action";

export interface WorkspaceSettingsFormProps {
  name: string;
  logoFileId: string | null;
  timezone: string;
  firmAddress: string;
  firmUen: string;
}

// The workspace name, firm address and UEN (used in document letterheads), the fixed time zone, and the logo. The logo preview reads the stored file.
export function WorkspaceSettingsForm({ name, logoFileId, timezone, firmAddress, firmUen }: WorkspaceSettingsFormProps) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(saveWorkspaceAction, null);
  const errors = state && !state.ok ? state.fieldErrors : {};
  return (
    <form action={formAction} className="card ws-form">
      <Field label="Workspace name">
        <TextInput name="name" defaultValue={name} required maxLength={120} />
      </Field>
      <FieldMessages messages={errors.name} />
      <Field label="Logo">
        <TextInput type="file" name="logo" accept="image/png,image/jpeg" />
      </Field>
      <FieldMessages messages={errors.logo} />
      <div className="li logo-prev">
        {logoFileId ? (
          // eslint-disable-next-line @next/next/no-img-element -- a stored file served by our own route
          <img src={"/setup/workspace/logo?v=" + logoFileId} alt="Logo preview" />
        ) : (
          <span className="mut">Logo preview</span>
        )}
      </div>
      <details className="ws-more" open={Boolean(errors.firmAddress || errors.firmUen) || undefined}>
        <summary>Firm details: address, UEN and time zone</summary>
        <div className="stack">
          <Field label="Firm address">
            <TextArea name="firmAddress" defaultValue={firmAddress} rows={3} maxLength={300} />
          </Field>
          <FieldMessages messages={errors.firmAddress} />
          <Field label="UEN">
            <TextInput name="firmUen" defaultValue={firmUen} maxLength={20} autoComplete="off" />
          </Field>
          <FieldMessages messages={errors.firmUen} />
          <Field label="Time zone">
            <TextInput value={timezone} readOnly />
          </Field>
        </div>
      </details>
      <p className="form-error" role="alert">{state && !state.ok && Object.keys(errors).length === 0 ? state.error : ""}</p>
      <div className="acts">
        <RemoveLogoButton disabled={!logoFileId} />
        <Button type="submit" variant="primary" disabled={pending}>
          Save changes
        </Button>
      </div>
    </form>
  );
}
