"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui";
import type { ActionState } from "@/app/(staff)/_shared/action-result";
import { FormError } from "@/app/(staff)/_shared/FormError";
import { useResultUntil } from "@/app/(staff)/_shared/use-result-until";
import { generateLetterAction } from "../actions/generate-letter-action";
import { AddJoinedButton } from "./AddJoinedButton";

// stamp: what the agreement says now (draft-stamp.ts); what a press said goes when that changes.
export function GenerateLetterButton({ agreementId, label, stamp }: { agreementId: string; label: string; stamp: string }) {
  const [result, formAction, pending] = useActionState<ActionState<{ missing: string[]; notes: string[]; joined: string[] }>, FormData>(generateLetterAction, null);
  const state = useResultUntil(result, stamp);
  const joined = state?.ok ? state.joined : (state?.fieldErrors.joined ?? []);
  return (
    <div className="money-send">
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
        <FormError state={state} shownKeys={["joined"]} />
      </form>
      {joined.length > 0 ? <AddJoinedButton key={joined.join()} agreementId={agreementId} names={joined} /> : null}
    </div>
  );
}
