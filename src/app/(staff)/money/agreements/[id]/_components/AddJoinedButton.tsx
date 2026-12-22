"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui";
import type { ActionState } from "@/app/(staff)/_shared/action-result";
import { FormError } from "@/app/(staff)/_shared/FormError";
import { generateLetterAction } from "../actions/generate-letter-action";

// Puts whoever joined the company since the letter was made into it, as the people already there are written.
export function AddJoinedButton({ agreementId, names }: { agreementId: string; names: readonly string[] }) {
  const [state, formAction, pending] = useActionState<ActionState<{ missing: string[]; notes: string[]; joined: string[] }>, FormData>(generateLetterAction, null);
  const added = state?.ok && state.joined.length === 0;
  return (
    <form action={formAction} className="money-send">
      <input type="hidden" name="agreementId" value={agreementId} />
      <input type="hidden" name="addJoined" value="yes" />
      {added ? null : (
        <Button type="submit" disabled={pending} icon="plus">
          {pending ? "Adding…" : names.length === 1 ? "Add them to the letter" : "Add all " + names.length + " to the letter"}
        </Button>
      )}
      {state?.ok ? (
        <p className="foot-note" role="status">
          {state.notes.join(" ")} {added ? "Read the letter before it goes out." : "The letter has no line left to copy for them. Open it and write them in."}
        </p>
      ) : null}
      <FormError state={state} />
    </form>
  );
}
