"use client";

import { useActionState, useContext } from "react";
import { Button } from "@/components/ui";
import { wordTemplateNeedsText } from "@/lib/templates/oak-doc/word-template-needs-text";
import { buttonClasses } from "@/components/ui/buttonClasses";
import { WORD_FILE_UNREAD } from "@/lib/templates/word-template-notes";
import { FormError } from "../../../../_shared/FormError";
import { replaceWordFileAction } from "../actions/replace-word-file-action";
import { TemplateVersionContext } from "./template-version-context";

type ReplaceState = Awaited<ReturnType<typeof replaceWordFileAction>> | null;

export interface WordTemplateCardProps {
  templateId: string;
  fileName: string;
  /** "12 KB", worked out on the server. */
  sizeText: string;
  /** True when the Word file is in storage and can be downloaded and used. */
  fileState: "ready" | "missing" | "mismatch" | "unread";
  canReplace: boolean;
  /** The template is turned off: its file can be downloaded, not replaced. */
  off?: boolean;
  /** What the template needs that Oakportal cannot fill yet; empty when it is ready. */
  needs: string[];
}

// A Word template's file: what it is, a Download Word file link, and (for people who may change templates, while it is on) Replace Word file.
// Word templates are never edited in the app.
export function WordTemplateCard({ templateId, fileName, sizeText, fileState, canReplace, off = false, needs }: WordTemplateCardProps) {
  const token = useContext(TemplateVersionContext);
  const replace = (previous: ReplaceState, formData: FormData) =>
    token.save(
      (seenVersion) => {
        formData.set("seenVersion", String(seenVersion));
        return replaceWordFileAction(previous, formData);
      },
      (result) => (result.ok ? result.version : undefined),
    );
  const [state, action, pending] = useActionState<ReplaceState, FormData>(replace, null);
  const fileReady = fileState === "ready";
  return (
    <div className="li boxed">
      <span className="a">
        <b>{fileName}</b>
        <span>
          {fileReady ? sizeText + (off ? "." : ". Edit it in Word, then replace the file here.") : fileState === "unread" ? WORD_FILE_UNREAD : fileState === "mismatch" ? "This Word file doesn't match its record. Upload the right file here." : "The Word file hasn't been imported yet. Upload it here, or an administrator can restore Word files in Setup › Backup."}
        </span>
        {fileReady ? <span>{wordTemplateNeedsText(needs)}</span> : null}
        {state?.ok ? (
          <span role="status">
            Word file replaced. It has {state.fieldCount} {state.fieldCount === 1 ? "field" : "fields"}.
            {state.unsupported.length > 0 ? " It uses " + state.unsupported.join(" and ") + ", which Oakportal can't fill in yet." : ""}
          </span>
        ) : null}
        {state && !state.ok ? <FormError state={state} shownKeys={[]} /> : null}
      </span>
      {fileReady ? (
        <a className={buttonClasses({ size: "sm" })} href={"/setup/templates/" + templateId + "/word-file"} download>
          Download Word file
        </a>
      ) : null}
      {canReplace && fileState !== "unread" ? (
        <form action={action} className="co-form" noValidate>
          <input type="hidden" name="templateId" value={templateId} />
          <input type="file" name="file" accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document" required disabled={pending} aria-label="Word file (.docx)" />
          <Button type="submit" size="sm" disabled={pending}>
            {pending ? "Replacing" : "Replace Word file"}
          </Button>
        </form>
      ) : null}
    </div>
  );
}
