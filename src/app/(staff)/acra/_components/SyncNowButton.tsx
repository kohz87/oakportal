"use client";

import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui";
import { syncAcraNowAction, type SyncAcraNowState } from "../actions/sync-acra-now-action";
import { useAcraSyncWatch } from "./use-acra-sync-watch";

const INITIAL: SyncAcraNowState = { ok: false };
const STARTED = "Sync started. It can take 10 minutes or more; this page updates while it runs.";

// Starts a sync of the ACRA records. Shown only to people who can update ACRA records. While a sync runs (and for a short while after the
// click, before the page has seen it start) the page is refreshed every few seconds, and the refreshing stops when the sync is over.
export function SyncNowButton({ running }: { running: boolean }) {
  const router = useRouter();
  const { watching, startWatching } = useAcraSyncWatch(running);
  const [state, formAction, pending] = useActionState(async () => {
    const result = await syncAcraNowAction();
    if (result.ok) startWatching();
    // A refusal (a sync is already running) means the page is out of date: show its real state.
    else router.refresh();
    return result;
  }, INITIAL);

  return (
    <form action={formAction}>
      <Button type="submit" disabled={pending || watching}>
        Sync now
      </Button>
      {watching ? <p role="status" className="notice">{STARTED}</p> : null}
      {state.error ? <p role="alert" className="notice">{state.error}</p> : null}
    </form>
  );
}
