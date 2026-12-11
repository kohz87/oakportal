"use client";

import { useActionState, useEffect, useState } from "react";
import { Button, Dialog } from "@/components/ui";
import type { ActionState } from "../../../_shared/action-result";
import { publishRuleAction } from "../actions/publish-rule-action";
import { FormErrorList } from "./FormErrorList";

export interface PublishRuleButtonProps {
  ruleId: string;
  ruleName: string;
  draftRevision: number;
  nextVersion: number;
}

// Publishes the saved draft after a confirmation. A published version is locked from then on.
export function PublishRuleButton({ ruleId, ruleName, draftRevision, nextVersion }: PublishRuleButtonProps) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState<ActionState, FormData>(publishRuleAction, null);
  useEffect(() => {
    if (state?.ok) setOpen(false);
  }, [state]);
  return (
    <>
      <Button variant="primary" icon="check" onClick={() => setOpen(true)}>Publish changes</Button>
      <Dialog open={open} onClose={() => setOpen(false)} label="Publish changes">
        <h2>{"Publish " + ruleName + "?"}</h2>
        <p className="foot-note">
          {"This makes the saved draft version " + nextVersion + ". Published versions are locked and cannot be edited. Later changes start a new draft."}
        </p>
        <FormErrorList state={state} />
        <form action={formAction} className="acts">
          <input type="hidden" name="ruleId" value={ruleId} />
          <input type="hidden" name="expectedDraftRevision" value={draftRevision} />
          <Button onClick={() => setOpen(false)}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={pending}>Publish</Button>
        </form>
      </Dialog>
    </>
  );
}
