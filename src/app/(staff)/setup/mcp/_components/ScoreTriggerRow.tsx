"use client";

import { useCallback, useState, useTransition } from "react";
import { Dialog } from "@/components/ui";
import type { ScoreTriggerView } from "@/server/score/score-trigger-view";
import { saveScoreTriggerAction } from "../actions/save-score-trigger-action";
import { ScoreTriggerForm } from "./ScoreTriggerForm";

export interface ScoreTriggerRowProps {
  trigger: ScoreTriggerView;
}

// One Score trigger as a mockup row: the trigger name, a line under it, and the on/off checkbox on the right, which
// saves at once. The address and secret open in a dialog when the row is clicked.
export function ScoreTriggerRow({ trigger }: ScoreTriggerRowProps) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const [enabled, setEnabled] = useState(trigger.enabled);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const toggle = (next: boolean) => {
    setEnabled(next);
    setError(null);
    start(async () => {
      const formData = new FormData();
      formData.set("kind", trigger.kind);
      formData.set("triggerUrl", trigger.triggerUrl);
      formData.set("secret", "");
      if (next) formData.set("enabled", "on");
      const result = await saveScoreTriggerAction({}, formData);
      if (!result.ok) {
        setEnabled(!next);
        setError(result.error ?? "The trigger could not be changed.");
      }
    });
  };
  const sub = trigger.configured
    ? trigger.lastStatus ? "Last call: " + trigger.lastStatus : "Not called yet"
    : "Not set up: add its address and secret";
  return (
    <>
      <div className="li mcp-trigger">
        <button type="button" className="cell-link a" aria-haspopup="dialog" title={trigger.configured ? "Edit trigger" : "Set up trigger"} onClick={() => setOpen(true)}>
          <b>{trigger.label}</b>
          <span>{error ?? sub}</span>
        </button>
        <input
          type="checkbox"
          aria-label={trigger.label + " switched on"}
          checked={enabled}
          disabled={pending || !trigger.configured}
          onChange={(event) => toggle(event.target.checked)}
        />
      </div>
      <Dialog open={open} onClose={close} label={trigger.label}>
        <h2>{trigger.label}</h2>
        <ScoreTriggerForm trigger={trigger} onDone={close} />
      </Dialog>
    </>
  );
}
