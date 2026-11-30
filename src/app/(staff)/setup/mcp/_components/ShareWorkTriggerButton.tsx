"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui";
import type { ScoreTriggerKindName } from "@/lib/score/trigger-kinds";
import { shareWorkTriggerAction } from "../actions/share-work-trigger-action";

export interface ShareWorkTriggerButtonProps {
  kind: ScoreTriggerKindName;
  // Why copying is not allowed right now (unsaved changes, row switched off); the button is disabled and says so.
  blockedReason: string | null;
}

// "Use for all work kinds" on a work row: the server copies this row's saved address and secret to the other work rows.
export function ShareWorkTriggerButton({ kind, blockedReason }: ShareWorkTriggerButtonProps) {
  const [note, setNote] = useState<{ text: string; failed: boolean } | null>(null);
  const [pending, start] = useTransition();
  const share = () => {
    setNote(null);
    start(async () => {
      const formData = new FormData();
      formData.set("kind", kind);
      const result = await shareWorkTriggerAction({}, formData);
      setNote(result.ok ? { text: result.message ?? "Copied", failed: false } : { text: result.error ?? "The trigger could not be copied.", failed: true });
    });
  };
  return (
    <>
      <Button type="button" disabled={pending || blockedReason !== null} onClick={share}>
        {pending ? "Copying…" : "Use for all work kinds"}
      </Button>
      {blockedReason ? <span className="foot-note">{blockedReason}</span> : null}
      {note ? <span className="foot-note" role={note.failed ? "alert" : "status"}>{note.text}</span> : null}
    </>
  );
}
