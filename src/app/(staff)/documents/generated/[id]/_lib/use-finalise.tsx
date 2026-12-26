"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ConfirmDialog, useToast } from "@/components/ui";
import { actionFailureText } from "../../../../_shared/action-failure-text";
import { finaliseGeneratedAction } from "../actions/finalise-generated-action";

const LOST = "Oakportal could not be reached. Try again.";

// Finalises a draft. When something is open in it that a person may mean so, dialog names it and asks first; what it named goes along, so that nothing else is ever finalised unsaid.
export function useFinalise(documentId: string): { busy: boolean; finalise: () => Promise<void>; dialog: ReactNode } {
  const router = useRouter();
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState<string[]>([]);
  const send = async (confirmed: readonly string[]) => {
    const form = new FormData();
    form.set("documentId", documentId);
    for (const need of confirmed) form.append("confirmed", need);
    setBusy(true);
    const result = await finaliseGeneratedAction(null, form).catch(() => null);
    setBusy(false);
    const asks = result && !result.ok ? (result.fieldErrors.open ?? []) : [];
    setOpen(asks);
    if (asks.length > 0) return;
    if (!result?.ok) return toast(actionFailureText(result) ?? LOST);
    toast("Finalised. Its PDF is in the vault.");
    router.refresh();
  };
  const dialog = (
    <ConfirmDialog open={open.length > 0} title="Finalise a document that is not complete?" confirmLabel="Finalise as it is" cancelLabel="Go back" pending={busy} onConfirm={() => void send(open)} onCancel={() => setOpen([])}>
      <ul>
        {open.map((need) => (
          <li key={need}>{need}</li>
        ))}
      </ul>
      <p>If it is meant so, finalise it as it is. Its text is locked then.</p>
    </ConfirmDialog>
  );
  return { busy, finalise: () => send([]), dialog };
}
