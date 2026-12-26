"use client";

import { useState, useTransition } from "react";
import { Button, ConfirmDialog, useToast } from "@/components/ui";
import type { ScopeProblem } from "@/server/agreements/list-scope-problems";
import { takeCurrentScopeAction } from "../actions/take-current-scope-action";

export interface TakeCurrentScopeButtonProps {
  agreementId: string;
  itemId: string;
  service: string;
  offer: NonNullable<ScopeProblem["offer"]>;
  /** The agreement is in effect: its own wording is lost, and only new documents print this one. */
  isEffective: boolean;
}

// Shows the wording Setup has now, says how much later it is than the agreed one, and puts it on the agreement only when the person says so.
export function TakeCurrentScopeButton({ agreementId, itemId, service, offer, isEffective }: TakeCurrentScopeButtonProps) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const take = () =>
    start(async () => {
      setError(null);
      const result = await takeCurrentScopeAction({ agreementId, itemId, seenVersion: offer.version });
      if (!result.ok) return setError(result.error);
      setOpen(false);
      toast("The scope of work for " + service + " is now version " + offer.version + ".");
    });
  return (
    <>
      <Button size="sm" onClick={() => setOpen(true)}>
        See the current wording
      </Button>
      <ConfirmDialog open={open} title={"Use the current wording for " + service + "?"} confirmLabel={pending ? "Saving…" : "Use this wording"} pending={pending} error={error} onConfirm={take} onCancel={() => { setOpen(false); setError(null); }}>
        {isEffective ? (
          <>
            <p>This agreement is in effect, and its own wording for this service isn&apos;t kept in Oakportal. The wording below is today&apos;s from Setup. Compare it with the signed paper before you use it.</p>
            <p>{offer.age}</p>
            <p>Only new documents print it. Letters already made, sent or signed don&apos;t change. If the agreed Word file comes back, you can go back to it here.</p>
          </>
        ) : (
          <>
            <p>{offer.age}</p>
            <p>It may say something else than what was agreed, so read it first. Only this service on this agreement changes. A letter that was final becomes a draft again.</p>
          </>
        )}
        {/* Filled in by our own renderer, which escapes every value. */}
        <div className="pdf tpl-preview" dangerouslySetInnerHTML={{ __html: offer.html }} />
      </ConfirmDialog>
    </>
  );
}
