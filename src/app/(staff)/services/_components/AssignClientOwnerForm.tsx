"use client";

import { endSentence } from "@/lib/labels/end-sentence";
import { useSavedToast } from "@/app/(staff)/_shared/use-saved-toast";
import { useActionState, useEffect } from "react";
import { Button, Field, SelectInput, type SelectOption } from "@/components/ui";
import type { ActionState } from "../../_shared/action-result";
import { FormError } from "../../_shared/FormError";
import { useRevealNewRow } from "../../_shared/use-reveal-new-row";
import { assignClientOwnerAction } from "../actions/assign-client-owner-action";

export interface AssignClientOwnerFormProps {
  clientServiceId: string;
  companyName: string;
  ownerUserId: string | null;
  /** "No owner" then every workspace member (serviceOwnerOptions). */
  ownerOptions: readonly SelectOption[];
  onDone: () => void;
}

// Owner picker for a service's client. The sentence above the field says the owner covers every service of the client, so it is read
// before the choice is made. Closes once saved, and the list scrolls back to the row the dialog was opened from.
export function AssignClientOwnerForm({ clientServiceId, companyName, ownerUserId, ownerOptions, onDone }: AssignClientOwnerFormProps) {
  const [state, formAction, pending] = useActionState<ActionState<{ id: string }>, FormData>(assignClientOwnerAction, null);
  useSavedToast(state, "Owner changed");
  useRevealNewRow(state && state.ok ? state : null);
  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);
  return (
    <form action={formAction} className="co-form">
      <input type="hidden" name="clientServiceId" value={clientServiceId} />
      <p className="foot-note">{endSentence("The owner looks after the client, so it applies to every service for " + companyName)}</p>
      <Field label="Owner">
        <SelectInput name="owner" options={ownerOptions} defaultValue={ownerUserId ?? ""} />
      </Field>
      <FormError state={state} />
      <div className="acts end">
        <Button onClick={onDone}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={pending}>
          Save owner
        </Button>
      </div>
    </form>
  );
}
