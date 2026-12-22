"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui";
import type { ActionState } from "@/app/(staff)/_shared/action-result";
import { FormError } from "@/app/(staff)/_shared/FormError";
import { generateLetterAction } from "../actions/generate-letter-action";

export function GenerateLetterButton({ agreementId, label }: { agreementId: string; label: string }) {
  const [state, formAction, pending] = useActionState<ActionState<{ missing: string[]; notes: string[] }>, FormData>(generateLetterAction, null);
  return (
    <form action={formAction}>
      <input type="hidden" name="agreementId" value={agreementId} />
      <Button type="submit" disabled={pending} icon="receipt">
        {pending ? "Rendering…" : label}
      </Button>
      {state?.ok && state.missing.length > 0 ? (
        <p className="foot-note">Rendered. These letter details are still empty: {state.missing.join(", ")}.</p>
      ) : null}
      {state?.ok && state.missing.length === 0 ? <p className="foot-note">Rendered from the current draft.</p> : null}
      {state?.ok ? state.notes.map((note) => <p key={note} className="foot-note" role="status">{note}</p>) : null}
      <FormError state={state} />
    </form>
  );
}
