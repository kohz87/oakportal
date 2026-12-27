"use client";

import Link from "next/link";
import { Button } from "@/components/ui";
import { envelopeHref } from "@/lib/links/envelope-href";
import type { ActionState } from "@/app/(staff)/_shared/action-result";
import { FormError } from "@/app/(staff)/_shared/FormError";
import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";
import { useResultUntil } from "@/app/(staff)/_shared/use-result-until";
import { sendForSigningAction } from "../actions/send-for-signing-action";
import { AddJoinedButton } from "./AddJoinedButton";

export interface SigningLetter {
  id: string;
  title: string;
  /** Where and when it was made, and where it stands. */
  note: string;
}

// ask: the question which of letters goes, where nothing says it; else about says which letter it is. stamp: what the agreement says now (draft-stamp.ts); what a press said goes when that changes.
export function SendForSigningButton({ agreementId, stamp, about, ask }: { agreementId: string; stamp: string; about: string; ask: { question: string; letters: SigningLetter[] } | null }) {
  const { state: result, pending, blocked, formProps } = useKeptForm<ActionState<{ envelopeId: string }>>(sendForSigningAction, null);
  const state = useResultUntil(result, stamp);
  const joined = state?.ok === false ? (state.fieldErrors.joined ?? []) : [];
  return (
    <div className="money-send">
      <form {...formProps} className="money-send">
        <input type="hidden" name="agreementId" value={agreementId} />
        {ask ? (
          <fieldset className="agreement-picks">
            <legend>{ask.question}</legend>
            {ask.letters.map(({ id, title, note }) => (
              <label key={id} className="li wiz-pick">
                <input type="radio" name="letterId" value={id} />
                <span className="a">
                  <b>{title}</b>
                  <span>{note}</span>
                </span>
              </label>
            ))}
          </fieldset>
        ) : null}
        <p className="foot-note">{ask ? "Opens the envelope it is in, or creates one with its signers. Nothing is sent to them yet." : about}</p>
        {ask ? <p className="foot-note">Signing a letter made in Generate documents does not activate the agreement: do that here afterwards.</p> : null}
        <Button type="submit" variant="primary" disabled={blocked} icon="pen">
          {pending ? "Preparing…" : "Prepare for signing"}
        </Button>
        {state?.ok ? (
          <p className="foot-note">
            Envelope ready. <Link href={envelopeHref(state.envelopeId)}>Open the envelope</Link>.
          </p>
        ) : null}
        <FormError state={state} shownKeys={["joined"]} />
        {joined.length > 0 ? (
          <Button type="submit" name="withoutJoined" value={JSON.stringify(joined)} disabled={blocked}>
            Prepare without them
          </Button>
        ) : null}
      </form>
      {joined.length > 0 ? <AddJoinedButton key={joined.join()} agreementId={agreementId} names={joined} /> : null}
    </div>
  );
}
