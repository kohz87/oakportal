"use client";

import { useTransition } from "react";
import { Button, useToast } from "@/components/ui";
import { returnToAgreedScopeAction } from "../actions/return-to-agreed-scope-action";

export interface ReturnToAgreedScopeButtonProps {
  agreementId: string;
  itemId: string;
  service: string;
}

// Puts the agreed scope of work back on a service with one press.
export function ReturnToAgreedScopeButton({ agreementId, itemId, service }: ReturnToAgreedScopeButtonProps) {
  const { toast } = useToast();
  const [pending, start] = useTransition();
  const goBack = () =>
    start(async () => {
      const result = await returnToAgreedScopeAction({ agreementId, itemId });
      toast(result.ok ? "New documents print the agreed scope of work for " + service + " again." : result.error);
    });
  return (
    <Button size="sm" onClick={goBack} disabled={pending}>
      {pending ? "Saving…" : "Go back to the agreed wording"}
    </Button>
  );
}
