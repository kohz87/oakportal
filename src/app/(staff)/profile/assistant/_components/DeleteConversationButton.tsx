"use client";

import { useCallback, useState, useTransition } from "react";
import { Button, Dialog } from "@/components/ui";
import { deleteConversationAction } from "../actions/delete-conversation-action";

// Deletes one saved conversation (only the owner sees the button). A saved conversation cannot be brought back, so ask first.
export function DeleteConversationButton({ id, title }: { id: string; title: string }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const close = useCallback(() => setOpen(false), []);

  function run() {
    const formData = new FormData();
    formData.set("id", id);
    start(async () => {
      try {
        const result = await deleteConversationAction(null, formData);
        if (result.ok) {
          setError(null);
          setOpen(false);
        } else {
          setError(result.error);
        }
      } catch {
        setError("The conversation could not be deleted. Try again.");
      }
    });
  }

  return (
    <>
      <Button
        variant="danger"
        onClick={() => {
          setError(null);
          setOpen(true);
        }}
      >
        Delete
      </Button>
      <Dialog open={open} onClose={close} label="Delete saved conversation">
        <h2>Delete this conversation?</h2>
        <p className="foot-note">{"“" + title + "” will be removed from your saved conversations. This cannot be undone."}</p>
        <div className="acts end">
          <Button onClick={close}>Cancel</Button>
          <Button variant="danger" disabled={pending} onClick={run}>
            {pending ? "Deleting..." : "Delete conversation"}
          </Button>
        </div>
        {error ? (
          <p role="alert" className="form-error full">
            {error}
          </p>
        ) : null}
      </Dialog>
    </>
  );
}
