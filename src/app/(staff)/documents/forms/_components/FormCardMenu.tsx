"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ConfirmDialog, MoreMenu, useToast } from "@/components/ui";
import type { FormStatus } from "@/generated/prisma/enums";
import { duplicateFormAction } from "../[id]/actions/duplicate-form-action";
import { deleteFormAction } from "../[id]/actions/delete-form-action";
import { setFormStatusAction } from "../[id]/actions/set-form-status-action";
import type { FormActionState } from "../_lib/form-action-state";
import { CopyLinkButton } from "./CopyLinkButton";

export interface FormCardMenuProps {
  formId: string;
  title: string;
  status: FormStatus;
  /** The public link; null for a form that is not published, so there is nothing to copy. */
  url: string | null;
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
}

type Busy = "copy" | "archive" | "restore" | "delete" | null;

// The "more" menu on a form card: responses, edit, copy, copy the link, archive or restore, and delete an archived form.
// Only the actions the person may take are listed. A copy opens the copy's builder; archiving and deleting ask first.
export function FormCardMenu({ formId, title, status, url, canCreate, canUpdate, canDelete }: FormCardMenuProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [busy, setBusy] = useState<Busy>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<"archive" | "delete" | null>(null);

  function failed(result: FormActionState) {
    setError(result && !result.ok ? result.error : "Something went wrong. Try again.");
  }

  async function copy() {
    setBusy("copy");
    setError(null);
    try {
      const result = await duplicateFormAction({ formId });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      toast("Form copied");
      router.push("/documents/forms/" + result.formId + "/builder");
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    } finally {
      setBusy(null);
    }
  }

  async function changeStatus(next: "ARCHIVED" | "DRAFT", busyAs: Busy) {
    setBusy(busyAs);
    setError(null);
    const data = new FormData();
    data.set("formId", formId);
    data.set("status", next);
    try {
      const result = await setFormStatusAction(null, data);
      if (!result || !result.ok) {
        failed(result);
        return;
      }
      setConfirm(null);
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    } finally {
      setBusy(null);
    }
  }

  async function remove() {
    setBusy("delete");
    setError(null);
    const data = new FormData();
    data.set("formId", formId);
    try {
      const result = await deleteFormAction(null, data);
      if (!result || !result.ok) {
        failed(result);
        return;
      }
      setConfirm(null);
      router.push("/documents/forms");
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    } finally {
      setBusy(null);
    }
  }

  const archived = status === "ARCHIVED";
  const busyText: Record<Exclude<Busy, null>, string> = {
    copy: "Copying the form…",
    archive: "Archiving the form…",
    restore: "Restoring the form…",
    delete: "Moving the form to the recycle bin…",
  };

  return (
    <>
      <MoreMenu label={"More actions for " + title}>
        {(close) => (
          <>
            <Link href={"/documents/forms/" + formId + "?tab=responses"} onClick={close}>
              Responses
            </Link>
            {canUpdate ? (
              <Link href={"/documents/forms/" + formId + "/builder"} onClick={close}>
                Edit
              </Link>
            ) : null}
            {canCreate ? (
              <button type="button" disabled={busy !== null} onClick={() => { close(); void copy(); }}>
                Duplicate
              </button>
            ) : null}
            {url ? <CopyLinkButton url={url} label="Copy link" /> : null}
            {canUpdate && !archived ? (
              <button type="button" disabled={busy !== null} onClick={() => { close(); setError(null); setConfirm("archive"); }}>
                Archive
              </button>
            ) : null}
            {canUpdate && archived ? (
              <button type="button" disabled={busy !== null} onClick={() => { close(); void changeStatus("DRAFT", "restore"); }}>
                Unarchive
              </button>
            ) : null}
            {canDelete && archived ? (
              <button type="button" disabled={busy !== null} onClick={() => { close(); setError(null); setConfirm("delete"); }}>
                Delete
              </button>
            ) : null}
          </>
        )}
      </MoreMenu>
      {busy ? <p role="status" className="foot-note">{busyText[busy]}</p> : null}
      {error && confirm === null ? (
        <p role="alert" className="form-error">
          {error}
        </p>
      ) : null}
      <ConfirmDialog
        open={confirm === "archive"}
        title="Archive this form?"
        confirmLabel="Archive form"
        pending={busy === "archive"}
        error={confirm === "archive" ? error : null}
        onConfirm={() => void changeStatus("ARCHIVED", "archive")}
        onCancel={() => setConfirm(null)}
      >
        <p>People will see a closed page and the form leaves the active list. Responses are kept.</p>
      </ConfirmDialog>
      <ConfirmDialog
        open={confirm === "delete"}
        title="Move this form to the recycle bin?"
        confirmLabel="Move to recycle bin"
        danger
        pending={busy === "delete"}
        error={confirm === "delete" ? error : null}
        onConfirm={() => void remove()}
        onCancel={() => setConfirm(null)}
      >
        <p>It moves to the recycle bin. You can restore it from there.</p>
      </ConfirmDialog>
    </>
  );
}
