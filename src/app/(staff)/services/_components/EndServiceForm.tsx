"use client";

import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";
import { useSavedToast } from "@/app/(staff)/_shared/use-saved-toast";

import { Button, DateInput, Field, TextInput } from "@/components/ui";
import { FieldMessages } from "@/app/(staff)/_shared/FieldMessages";
import { endServiceAction } from "../actions/end-service-action";
import type { ActionState } from "../../_shared/action-result";
import { FormError } from "../../_shared/FormError";

export function EndServiceForm({ clientServiceId }: { clientServiceId: string }) {
  const { state, blocked, formProps } = useKeptForm<ActionState>(endServiceAction, null);
  useSavedToast(state, "Service ended");
  const errors = state && !state.ok ? state.fieldErrors : {};
  return (
    <form {...formProps} className="work-form">
      <input type="hidden" name="clientServiceId" value={clientServiceId} />
      <Field label="End date">
        <DateInput name="endDate" required />
        <FieldMessages name="endDate" messages={errors.endDate} />
      </Field>
      <Field label="Reason (optional)">
        <TextInput name="reason" maxLength={500} />
        <FieldMessages name="reason" messages={errors.reason} />
      </Field>
      <FormError state={state} shownKeys={["endDate", "reason"]} />
      <div className="acts">
        <Button type="submit" disabled={blocked}>End service</Button>
      </div>
    </form>
  );
}
