"use client";

import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui";
import { acceptSmallerAcraRegisterAction, type AcceptSmallerAcraRegisterState } from "../actions/accept-smaller-acra-register-action";
import { useAcraSyncWatch } from "./use-acra-sync-watch";

const INITIAL: AcceptSmallerAcraRegisterState = { ok: false };
const STARTED = "Accepted. The sync has started; it can take 10 minutes or more, and this page updates while it runs.";

// "Accept the smaller register", shown on the ACRA page only after a sync was refused for a drop in records, to people who can update ACRA
// records. refusal is the drops as the page shows them, so a click on an out-of-date page is refused. It accepts the smaller register for the
// next sync and starts that sync; the page is then refreshed until it shows the sync running (the Sync now button takes over from there).
export function AcceptSmallerRegisterButton({ refusal }: { refusal: string }) {
  const router = useRouter();
  const { watching, startWatching } = useAcraSyncWatch(false);
  const [state, formAction, pending] = useActionState(async () => {
    const result = await acceptSmallerAcraRegisterAction(refusal);
    if (result.ok) startWatching();
    // A refusal (the refusal changed, or a sync is running) means the page is out of date: show its real state.
    else router.refresh();
    return result;
  }, INITIAL);
  return (
    <form action={formAction}>
      <Button type="submit" disabled={pending || watching}>
        Accept the smaller register
      </Button>
      {watching ? <p role="status" className="notice">{STARTED}</p> : null}
      {state.error ? <p role="alert" className="notice">{state.error}</p> : null}
    </form>
  );
}
