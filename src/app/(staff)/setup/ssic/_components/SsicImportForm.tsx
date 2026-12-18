"use client";

import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";
import type { ActionState } from "@/app/(staff)/_shared/action-result";
import { FieldMessages } from "@/app/(staff)/_shared/FieldMessages";
import { Button, Field } from "@/components/ui";
import { importSsicCsvAction } from "../actions/import-ssic-csv-action";

type ImportState = ActionState<{ added: number; updated: number; restored: number; unchanged: number; skipped: number }>;

export interface SsicImportFormProps {
  onDone: () => void;
}

// Loads the official list from a CSV file (code, description). The result line counts what changed.
export function SsicImportForm({ onDone }: SsicImportFormProps) {
  const { state, pending, blocked, formProps } = useKeptForm<ImportState>(importSsicCsvAction, null);
  const errors = state && !state.ok ? state.fieldErrors : {};
  return (
    <form {...formProps} className="svc-form">
      <Field label="CSV file">
        <input type="file" name="file" accept=".csv,text/csv" required />
        <span className="foot-note">
          Two columns: code and description. Keep the code column as text so a leading zero stays. Existing codes are updated and
          archived ones restored.
        </span>
        <FieldMessages name="file" messages={errors.file} />
      </Field>
      {state?.ok ? (
        <p role="status">
          {state.added.toLocaleString("en-US")} added, {state.updated.toLocaleString("en-US")} updated, {state.restored.toLocaleString("en-US")}{" "}
          restored, {state.unchanged.toLocaleString("en-US")} unchanged, {state.skipped.toLocaleString("en-US")} skipped
        </p>
      ) : null}
      {state && !state.ok && state.error ? <p className="form-error" role="alert">{state.error}</p> : null}
      <div className="acts">
        {state?.ok ? (
          <Button type="button" variant="primary" onClick={onDone}>
            Done
          </Button>
        ) : (
          <>
            <Button type="button" onClick={onDone}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={blocked}>
              {pending ? "Importing…" : "Import"}
            </Button>
          </>
        )}
      </div>
    </form>
  );
}
