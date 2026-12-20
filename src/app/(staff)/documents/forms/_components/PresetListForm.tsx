"use client";

import { useEffect } from "react";
import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";
import { Button, TextInput, TextArea } from "@/components/ui";
import { createOptionPresetAction } from "../actions/create-option-preset-action";
import { replaceOptionPresetAction } from "../actions/replace-option-preset-action";
import type { FormActionState } from "../_lib/form-action-state";

// The template a person downloads: a header and two example rows, with a byte-order mark so Excel reads the accents.
export const PRESET_TEMPLATE_HREF = "data:text/csv;charset=utf-8," + encodeURIComponent("\uFEFFvalue,label\r\nSG,Singapore\r\nMY,Malaysia\r\n");

// Creates a list, or replaces the options of one, from a CSV file or pasted text. The first 20 bad rows are listed.
export function PresetListForm({ mode, presetId, onDone }: { mode: "create" | "replace"; presetId?: string; onDone: () => void }) {
  const submit = async (_previous: FormActionState, form: FormData): Promise<FormActionState> => {
    if (presetId) form.set("presetId", presetId);
    const result = mode === "create" ? await createOptionPresetAction(form) : await replaceOptionPresetAction(form);
    return result;
  };
  const { state, blocked, formProps } = useKeptForm<FormActionState>(submit, null);
  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);
  const errors = state?.ok === false ? (state.fieldErrors.csv ?? []).slice(0, 20) : [];
  return (
    <form {...formProps} className="preset-form">
      {mode === "create" ? (
        <label>
          List name
          <TextInput name="name" required maxLength={120} />
        </label>
      ) : null}
      <label>
        CSV file
        <input type="file" name="file" accept=".csv,text/csv" />
      </label>
      <label>
        Or paste CSV
        <TextArea name="csv" rows={6} placeholder={"value,label\nSG,Singapore"} />
      </label>
      <p className="mut">
        <a href={PRESET_TEMPLATE_HREF} download="preset-list-template.csv">Download a CSV template</a>
      </p>
      {state?.ok === false ? <p role="alert" className="field-error">{state.error}</p> : null}
      {errors.length > 0 ? (
        <ul className="field-error">
          {errors.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      ) : null}
      <div className="acts">
        <Button type="submit" variant="primary" disabled={blocked}>
          {mode === "create" ? "Create list" : "Replace list"}
        </Button>
      </div>
    </form>
  );
}
