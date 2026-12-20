"use client";

import { useRouter } from "next/navigation";
import { startTransition, useActionState, useState } from "react";
import { Button, ConfirmDialog, MoreMenu } from "@/components/ui";
import type { FormStatus } from "@/generated/prisma/enums";
import { deleteFormAction } from "../actions/delete-form-action";
import { setFormStatusAction } from "../actions/set-form-status-action";
import type { FormActionState } from "../../_lib/form-action-state";

export interface FormStatusButtonProps {
  formId: string;
  status: FormStatus;
  /** May the person move an archived form to the recycle bin (forms delete). */
  canDelete?: boolean;
}

// The status actions for a form: publish a draft, publish changes, or unarchive. The "..." menu holds Unpublish, Archive and,
// for an archived form, Delete (to the recycle bin); archiving and deleting ask first.
export function FormStatusButton({ formId, status, canDelete = false }: FormStatusButtonProps) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState<FormActionState, FormData>(setFormStatusAction, null);
  const [asking, setAsking] = useState<"archive" | "delete" | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  function submit(next: "PUBLISHED" | "DRAFT" | "ARCHIVED") {
    const formData = new FormData();
    formData.set("formId", formId);
    formData.set("status", next);
    startTransition(() => formAction(formData));
  }
  async function remove() {
    setDeleting(true);
    setDeleteError(null);
    const data = new FormData();
    data.set("formId", formId);
    try {
      const result = await deleteFormAction(null, data);
      if (!result || !result.ok) {
        setDeleteError(result && !result.ok ? result.error : "Something went wrong. Try again.");
        return;
      }
      router.push("/documents/forms");
    } catch {
      setDeleteError("Could not reach the server. Check your connection and try again.");
    } finally {
      setDeleting(false);
    }
  }
  const main =
    status === "PUBLISHED"
      ? { label: "Publish changes", next: "PUBLISHED" as const, primary: true }
      : status === "ARCHIVED"
        ? { label: "Unarchive", next: "DRAFT" as const, primary: false }
        : { label: "Publish", next: "PUBLISHED" as const, primary: true };
  return (
    <>
      <Button variant={main.primary ? "primary" : "default"} disabled={pending} onClick={() => submit(main.next)}>
        {main.label}
      </Button>
      {status === "ARCHIVED" && !canDelete ? null : (
      <MoreMenu label="More form actions">
        {(close) => (
          <>
            {status === "PUBLISHED" ? (
              <button type="button" disabled={pending} onClick={() => { close(); submit("DRAFT"); }}>
                Unpublish
              </button>
            ) : null}
            {status !== "ARCHIVED" ? (
              <button type="button" disabled={pending} onClick={() => { close(); setAsking("archive"); }}>
                Archive
              </button>
            ) : null}
            {status === "ARCHIVED" && canDelete ? (
              <button type="button" onClick={() => { close(); setDeleteError(null); setAsking("delete"); }}>
                Delete
              </button>
            ) : null}
          </>
        )}
      </MoreMenu>
      )}
      {state && !state.ok ? <p role="alert" className="notice">{state.error}</p> : null}
      <ConfirmDialog
        open={asking === "archive"}
        title="Archive this form?"
        confirmLabel="Archive form"
        pending={pending}
        onConfirm={() => { submit("ARCHIVED"); setAsking(null); }}
        onCancel={() => setAsking(null)}
      >
        <p>People will see a closed page and the form leaves the active list. Responses are kept.</p>
      </ConfirmDialog>
      <ConfirmDialog
        open={asking === "delete"}
        title="Move this form to the recycle bin?"
        confirmLabel="Move to recycle bin"
        danger
        pending={deleting}
        error={deleteError}
        onConfirm={() => void remove()}
        onCancel={() => setAsking(null)}
      >
        <p>It moves to the recycle bin. You can restore it from there.</p>
      </ConfirmDialog>
    </>
  );
}
