"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button, Field, Icon, SelectInput, TextArea } from "@/components/ui";
import { uploadBizfileAction } from "../actions/upload-bizfile-action";
import { IDLE_BIZFILE_STATE } from "../_lib/bizfile-upload-state";

export interface BizfileUploadFormProps {
  companies: { id: string; name: string }[];
}

// Choose a BizFile and its company. The result shows here only when the file cannot be read; a read opens the intake item.
export function BizfileUploadForm({ companies }: BizfileUploadFormProps) {
  const [state, formAction, pending] = useActionState(uploadBizfileAction, IDLE_BIZFILE_STATE);
  const fieldErrors = state.status === "error" ? state.fieldErrors : {};
  return (
    <form action={formAction} className="stack">
      <label className="drop">
        <Icon name="upload" size={26} />
        <b>Drop a BizFile here, or choose a file</b>
        <span className="foot-note">PDF or image, up to 25 MB</span>
        <input type="file" name="file" accept="application/pdf,image/png,image/jpeg" required className="intake-file-input" />
      </label>
      <Field label="Company">
        <SelectInput
          name="companyId"
          defaultValue=""
          options={[{ value: "", label: "Choose a company" }, ...companies.map((company) => ({ value: company.id, label: company.name }))]}
        />
      </Field>
      {fieldErrors.companyId ? <span role="alert" className="foot-note">{fieldErrors.companyId.join(" ")}</span> : null}
      <Field label="Additional context (optional)">
        <TextArea name="additionalContext" rows={3} maxLength={500} placeholder="For example: focus on the registered address" />
      </Field>
      <div className="acts">
        <Button type="submit" variant="primary" icon="upload" disabled={pending}>
          {pending ? "Reading the file" : "Upload and read"}
        </Button>
      </div>
      {state.status === "error" ? <p role="alert" className="foot-note">{state.error}</p> : null}
      {state.status === "failed" ? (
        <p role="alert" className="foot-note">
          {state.error} The file is kept in the{" "}
          <Link href={"/documents/vault/" + state.documentId}>document vault</Link>.
        </p>
      ) : null}
      {state.status === "notConfigured" ? (
        <div className="li">
          <span className="a">
            <b>AI connector not set up</b>
            <span>
              The file is saved in the{" "}
              <Link href={"/documents/vault/" + state.documentId}>document vault</Link>. Add an AI connector in{" "}
              <Link href="/setup/connectors">Setup › Connectors</Link>, then upload the file again.
            </span>
          </span>
        </div>
      ) : null}
    </form>
  );
}
