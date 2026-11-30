"use client";

import { useCallback, useState, useTransition, type ChangeEvent } from "react";
import { Dialog } from "@/components/ui";
import { SCORE_WORK_KINDS } from "@/lib/score/trigger-kinds";
import type { ScoreTriggerView } from "@/server/score/score-trigger-view";
import { saveScoreTriggerAction } from "../actions/save-score-trigger-action";
import { ScoreTriggerForm } from "./ScoreTriggerForm";
import { ShareWorkTriggerButton } from "./ShareWorkTriggerButton";

export interface ScoreTriggerRowProps {
  trigger: ScoreTriggerView;
}

// One Score trigger as a mockup row: the trigger name, a line under it, and the on/off checkbox on the right, which
// saves at once. The address and secret open in a dialog when the row is clicked.
export function ScoreTriggerRow({ trigger }: ScoreTriggerRowProps) {
  const [open, setOpen] = useState(false);
  const [dirty, setDirty] = useState(false);
  const close = useCallback(() => {
    setOpen(false);
    setDirty(false);
  }, []);
  // The copy button copies the saved row, so it waits while the form holds a different address, secret or switch.
  const checkDirty = (event: ChangeEvent<HTMLDivElement>) => {
    const form = event.currentTarget.querySelector("form");
    if (!form) return;
    const values = new FormData(form);
    setDirty(values.get("triggerUrl") !== trigger.triggerUrl || String(values.get("secret") ?? "") !== "" || (values.get("enabled") === "on") !== trigger.enabled);
  };
  const [enabled, setEnabled] = useState(trigger.enabled);
  // The page can send a new "enabled" without this row being touched ("Use for all work kinds" switches the other rows on),
  // so the checkbox follows the prop whenever it changes (adjusted during render, not in an effect).
  const [seenEnabled, setSeenEnabled] = useState(trigger.enabled);
  if (seenEnabled !== trigger.enabled) {
    setSeenEnabled(trigger.enabled);
    setEnabled(trigger.enabled);
  }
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
        <div onChange={checkDirty}>
          <ScoreTriggerForm trigger={trigger} onDone={close} />
        </div>
        {trigger.configured && (SCORE_WORK_KINDS as readonly string[]).includes(trigger.kind) ? (
          <ShareWorkTriggerButton kind={trigger.kind} blockedReason={dirty ? "Save this row first" : !trigger.enabled ? "Switch this row on first" : null} />
        ) : null}
      </Dialog>
    </>
  );
}
