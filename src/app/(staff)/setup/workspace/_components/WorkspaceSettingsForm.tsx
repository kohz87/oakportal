"use client";

import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";
import { useSavedToast } from "@/app/(staff)/_shared/use-saved-toast";
import { useState } from "react";
import { Button, Field, MoreMenu, TextArea, TextInput } from "@/components/ui";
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

// The workspace name, firm address and UEN (used in document letterheads), the fixed time zone, and the logo. The logo preview reads the stored file. Address, UEN and time zone show from the card's "…".
export function WorkspaceSettingsForm({ name, logoFileId, timezone, firmAddress, firmUen }: WorkspaceSettingsFormProps) {
  const { state, blocked, formProps } = useKeptForm<ActionState>(saveWorkspaceAction, null);
  useSavedToast(state, "Settings saved");
  const errors = state && !state.ok ? state.fieldErrors : {};
  const [showFirm, setShowFirm] = useState(false);
  const firmOpen = showFirm || Boolean(errors.firmAddress || errors.firmUen);
  return (
    <form {...formProps} className="card ws-form">
      <Field label="Workspace name">
        <TextInput name="name" defaultValue={name} required maxLength={120} />
        <FieldMessages name="name" messages={errors.name} />
      </Field>
      <Field label="Logo">
        <TextInput type="file" name="logo" accept="image/png,image/jpeg" />
        <FieldMessages name="logo" messages={errors.logo} />
      </Field>
      <div className="li logo-prev">
        {logoFileId ? (
          // eslint-disable-next-line @next/next/no-img-element -- a stored file served by our own route
          <img src={"/setup/workspace/logo?v=" + logoFileId} alt="Logo preview" />
        ) : (
          <span className="mut">Logo preview</span>
        )}
      </div>
      <div className="ws-more stack" hidden={!firmOpen}>
        <div className="stack form-gap">
          <Field label="Firm address">
            <TextArea name="firmAddress" defaultValue={firmAddress} rows={3} maxLength={300} />
            <FieldMessages name="firmAddress" messages={errors.firmAddress} />
          </Field>
          <Field label="UEN">
            <TextInput name="firmUen" defaultValue={firmUen} maxLength={20} autoComplete="off" />
            <FieldMessages name="firmUen" messages={errors.firmUen} />
          </Field>
          <Field label="Time zone">
            <TextInput value={timezone} readOnly />
          </Field>
        </div>
      </div>
      <p className="form-error" role="alert">{state && !state.ok && Object.keys(errors).length === 0 ? state.error : ""}</p>
      {/* Save comes first in the page, so Enter in a box presses Save, never Remove logo; CSS shows Remove logo before it. */}
      <div className="acts ws-acts">
        <Button type="submit" variant="primary" disabled={blocked}>
          Save changes
        </Button>
        <RemoveLogoButton disabled={!logoFileId} />
        <MoreMenu label="More workspace settings">
          {(close) => (
            <button
              type="button"
              onClick={() => {
                setShowFirm((shown) => !shown);
                close();
              }}
            >
              {firmOpen ? "Hide firm details" : "Firm details…"}
            </button>
          )}
        </MoreMenu>
      </div>
    </form>
  );
}
