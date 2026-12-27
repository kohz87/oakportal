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
  /** Made in Generate documents, and not here. */
  isMade: boolean;
  /** Where it stands. */
  where: string;
}

// letters: the letters the agreement has; of several, the person chooses. stamp: what the agreement says now (draft-stamp.ts); what a press said goes when that changes.
export function SendForSigningButton({ agreementId, stamp, letters }: { agreementId: string; stamp: string; letters: SigningLetter[] }) {
  const { state: result, pending, blocked, formProps } = useKeptForm<ActionState<{ envelopeId: string }>>(sendForSigningAction, null);
  const state = useResultUntil(result, stamp);
  const joined = state?.ok === false ? (state.fieldErrors.joined ?? []) : [];
  return (
    <div className="money-send">
      <form {...formProps} className="money-send">
        <input type="hidden" name="agreementId" value={agreementId} />
        {letters.length > 1 ? (
          <fieldset className="agreement-picks">
            <legend>Which letter is to be signed?</legend>
            {letters.map(({ id, title, isMade, where }) => (
              <label key={id} className="li wiz-pick">
                <input type="radio" name="letterId" value={id} />
                <span className="a">
                  <b>{title}</b>
                  <span>{(isMade ? "Made in Generate documents" : "Made here") + " · " + where}</span>
                </span>
              </label>
            ))}
          </fieldset>
        ) : null}
        <p className="foot-note">{letters.length > 1 ? "Opens the envelope the letter is in, or creates one with its signers. Nothing is sent to them yet." : "Creates a signing envelope with the letter " + (letters[0]?.isMade ? "made in Generate documents " : "") + "and the signers. Nothing is sent to them yet."}</p>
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
