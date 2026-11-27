"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Icon } from "@/components/ui";
import { uploadBizfileAction } from "../actions/upload-bizfile-action";
import { IDLE_BIZFILE_STATE } from "../_lib/bizfile-upload-state";

// The drop zone (mockup): choosing a file uploads and reads it straight away, for the company picked in the Extraction
// settings card (a field of this form through its form attribute). The result shows here only when the file cannot be
// read; a read opens the intake item.
export function BizfileUploadForm() {
  const [state, formAction, pending] = useActionState(uploadBizfileAction, IDLE_BIZFILE_STATE);
  const fieldErrors = state.status === "error" ? state.fieldErrors : {};
  return (
    <form id="bizfile-form" action={formAction} className="co-form">
      <label className="drop">
        <Icon name="upload" size={26} />
        <b>{pending ? "Reading the file" : "Drop a BizFile here, or choose a file"}</b>
        <span className="foot-note">PDF or image, up to 25 MB</span>
        <input
          type="file"
          name="file"
          accept="application/pdf,image/png,image/jpeg"
          required
          disabled={pending}
          className="intake-file-input"
          onChange={(event) => {
            if (event.currentTarget.files?.length) event.currentTarget.form?.requestSubmit();
          }}
        />
      </label>
      {fieldErrors.companyId ? <span role="alert" className="foot-note">{fieldErrors.companyId.join(" ")}</span> : null}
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
