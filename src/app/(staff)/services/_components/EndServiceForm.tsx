"use client";

import { useSavedToast } from "@/app/(staff)/_shared/use-saved-toast";
import { useActionState } from "react";
import { Button, Field, TextInput } from "@/components/ui";
import { endServiceAction } from "../actions/end-service-action";
import type { ActionState } from "../../_shared/action-result";
import { FormError } from "../../_shared/FormError";

export function EndServiceForm({ clientServiceId }: { clientServiceId: string }) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(endServiceAction, null);
  useSavedToast(state, "Service ended");
  return (
    <form action={formAction} className="work-form">
      <input type="hidden" name="clientServiceId" value={clientServiceId} />
      <Field label="End date">
        <TextInput name="endDate" type="date" required />
      </Field>
      <Field label="Reason (optional)">
        <TextInput name="reason" maxLength={500} />
      </Field>
      <FormError state={state} />
      <div className="acts">
        <Button type="submit" disabled={pending}>End service</Button>
      </div>
    </form>
  );
}
