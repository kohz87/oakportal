"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui";
import type { ActionState } from "../../../_shared/action-result";
import { startDraftAction } from "../actions/start-draft-action";
import { FormErrorList } from "./FormErrorList";

// Opens a draft of the published version so it can be edited.
export function StartDraftButton({ ruleId }: { ruleId: string }) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(startDraftAction, null);
  return (
    <form action={formAction} className="stack">
      <input type="hidden" name="ruleId" value={ruleId} />
      <div className="acts">
        <Button type="submit" icon="pen" size="sm" disabled={pending}>Edit</Button>
      </div>
      <FormErrorList state={state} />
    </form>
  );
}
