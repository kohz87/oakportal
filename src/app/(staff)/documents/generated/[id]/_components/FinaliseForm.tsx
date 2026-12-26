"use client";

import { Button } from "@/components/ui";
import { useFinalise } from "../_lib/use-finalise";

// Locks a draft and files its PDF in the company vault.
export function FinaliseForm({ documentId, primary = true }: { documentId: string; primary?: boolean }) {
  const { busy, finalise, dialog } = useFinalise(documentId);
  return (
    <>
      <Button variant={primary ? "primary" : "default"} icon="lock" disabled={busy} onClick={() => void finalise()}>
        Finalise
      </Button>
      {dialog}
    </>
  );
}
