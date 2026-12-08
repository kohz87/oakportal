"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui";
import { syncFirmCalendarAction } from "../actions/sync-firm-calendar-action";

export interface SyncCalendarButtonProps {
  connectorId: string;
}

// Runs one calendar sync now and shows the result line. The sync also runs by itself every half hour.
export function SyncCalendarButton({ connectorId }: SyncCalendarButtonProps) {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);

  function run() {
    start(async () => {
      const outcome = await syncFirmCalendarAction(connectorId);
      setResult(outcome.ok ? { ok: true, message: outcome.message } : { ok: false, message: outcome.error });
    });
  }

  return (
    <div className="stack">
      <div>
        <Button size="sm" disabled={pending} onClick={run}>
          {pending ? "Syncing" : "Sync calendar now"}
        </Button>
      </div>
      {result ? (
        <p role="status" className={result.ok ? "foot-note" : "form-error full"}>
          {result.message}
        </p>
      ) : null}
    </div>
  );
}
