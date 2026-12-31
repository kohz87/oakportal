"use client";

import Link from "next/link";
import { useActionState, useRef, type DragEvent, type RefObject } from "react";
import { Icon } from "@/components/ui";
import { AI_NEEDS_DEFAULT_TEXT } from "@/lib/ai/ai-needs-default-text";
import { BizfileExistsNotice } from "./BizfileExistsNotice";
import { uploadBizfileAction } from "../actions/upload-bizfile-action";
import { shouldSubmitBizfile } from "../_lib/should-submit-bizfile";
import { formSummaryText } from "../../../_shared/form-summary-text";
import { IDLE_BIZFILE_STATE } from "../_lib/bizfile-upload-state";

// The drop zone (mockup): dropping or choosing a file uploads and reads it straight away, for the company picked in the Extraction
// settings card (a field of this form through its form attribute). With no company yet the file waits, and choosing the
// company sends it (see BizfileUploadScreen). The result shows here only when the file cannot be
// read; a read opens the intake item.
export interface BizfileUploadFormProps {
  formRef: RefObject<HTMLFormElement | null>;
  /** True when a company is picked, so a chosen file can be sent now. */
  hasCompany: boolean;
  /** The name of a file that is waiting for a company, if any. */
  waitingFile: string | null;
  onWaiting: (name: string | null) => void;
  /** Show the link to Setup › Connectors (only for people who can open it). */
  canOpenSetup: boolean;
}

export function BizfileUploadForm({ formRef, hasCompany, waitingFile, onWaiting, canOpenSetup }: BizfileUploadFormProps) {
  const [state, formAction, pending] = useActionState(uploadBizfileAction, IDLE_BIZFILE_STATE);
  const fieldErrors = state.status === "error" ? state.fieldErrors : {};
  // The company line is shown above; the form message adds only what that line does not already say.
  const errorText = state.status === "error" ? formSummaryText({ ok: false, error: state.error, fieldErrors }, ["companyId"]) : "";
  const input = useRef<HTMLInputElement>(null);
  const take = (picked: File | undefined) => {
    if (!picked) return onWaiting(null);
    if (shouldSubmitBizfile(hasCompany ? "yes" : "", true)) formRef.current?.requestSubmit();
    else onWaiting(picked.name);
  };
  // A dropped file goes into the file field, so that it is sent as a chosen one is. Of several, the first: a BizFile is one file.
  const onDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    const [file] = event.dataTransfer.files;
    if (!file || pending || !input.current) return;
    const one = new DataTransfer();
    one.items.add(file);
    input.current.files = one.files;
    take(file);
  };
  return (
    <form id="bizfile-form" ref={formRef} action={formAction} className="co-form" noValidate>
      <label className="drop" onDragOver={(event) => event.preventDefault()} onDrop={onDrop}>
        <Icon name="upload" size={26} />
        <b>{pending ? "Reading the file" : "Drop a BizFile here, or choose a file"}</b>
        <span className="foot-note">PDF or image, up to 25 MB</span>
        <input
          ref={input}
          type="file"
          name="file"
          accept="application/pdf,image/png,image/jpeg"
          required
          disabled={pending}
          className="intake-file-input"
          onChange={(event) => take(event.currentTarget.files?.[0])}
        />
      </label>
      {waitingFile && !hasCompany ? (
        <span role="status" className="foot-note">
          {waitingFile} is ready. Choose the company above and the file will be read.
        </span>
      ) : null}
      {fieldErrors.companyId ? <span role="alert" className="foot-note">{fieldErrors.companyId.join(" ")}</span> : null}
      {state.status === "error" && errorText ? <p role="alert" className="foot-note">{errorText}</p> : null}
      {state.status === "failed" ? (
        <p role="alert" className="foot-note">
          {state.error} The file is kept in the{" "}
          <Link href={"/documents/vault/" + state.documentId}>document vault</Link>.
        </p>
      ) : null}
      {state.status === "exists" ? (
        <BizfileExistsNotice documentId={state.documentId} companyId={state.companyId} companyName={state.companyName} />
      ) : null}
      {state.status === "waiting" ? (
        <p role="status" className="foot-note">
          A new company with this UEN is already waiting for review.{" "}
          <Link href={"/documents/intake?item=" + state.proposalId}>Open it in the intake inbox</Link>. The file is saved in the{" "}
          <Link href={"/documents/vault/" + state.documentId}>document vault</Link>.
        </p>
      ) : null}
      {state.status === "notConfigured" && state.needsDefault ? (
        <div className="li">
          <span className="a">
            <b>Document reading needs a default AI connector</b>
            <span>
              {AI_NEEDS_DEFAULT_TEXT} The file is saved in the <Link href={"/documents/vault/" + state.documentId}>document vault</Link>.{" "}
              {canOpenSetup ? (
                <>
                  In <Link href="/setup/connectors">Setup › Connectors</Link>, open the one to use and choose Make default, then upload the file again.
                </>
              ) : (
                "Ask an administrator to choose one, then upload the file again."
              )}
            </span>
          </span>
        </div>
      ) : null}
      {state.status === "notConfigured" && !state.needsDefault ? (
        <div className="li">
          <span className="a">
            <b>Document reading is not set up</b>
            <span>
              The file is saved in the{" "}
              <Link href={"/documents/vault/" + state.documentId}>document vault</Link>. {canOpenSetup ? (
                <>
                  Set it up in <Link href="/setup/connectors">Setup › Connectors</Link>, then upload the file again.
                </>
              ) : (
                "Ask an administrator to set it up, then upload the file again."
              )}
            </span>
          </span>
        </div>
      ) : null}
    </form>
  );
}
