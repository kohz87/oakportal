"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui";
import { createBackupAction } from "../actions/create-backup-action";

// Starts a manual backup and refreshes the list when it has finished (or failed).
export function NewBackupButton() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const run = () =>
    start(async () => {
      const result = await createBackupAction();
      setError(result.ok ? null : result.error ?? "The backup could not be finished.");
      router.refresh();
    });
  return (
    <>
      <Button variant="primary" icon="db" disabled={pending} onClick={run}>
        {pending ? "Backing up" : "Back up now"}
      </Button>
      {error ? <span role="alert" className="notice">{error}</span> : null}
    </>
  );
}
