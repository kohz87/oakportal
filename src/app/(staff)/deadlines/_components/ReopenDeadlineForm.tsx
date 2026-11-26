"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui";
import { reopenDeadlineAction } from "../actions/reopen-deadline-action";
import type { ActionState } from "../../_shared/action-result";
import { FormError } from "../../_shared/FormError";

export function ReopenDeadlineForm({ deadlineId }: { deadlineId: string }) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(reopenDeadlineAction, null);
  return (
    <form action={formAction} className="work-form">
      <input type="hidden" name="deadlineId" value={deadlineId} />
      <FormError state={state} />
      <div className="acts">
        <Button type="submit" disabled={pending}>Reopen deadline</Button>
      </div>
    </form>
  );
}
