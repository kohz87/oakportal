"use client";

import { useTransition } from "react";
import { Button, useToast } from "@/components/ui";
import { checkUpdatesAction } from "../actions/check-updates-action";
import { checkToastText } from "../_lib/check-toast-text";

// Asks the server to look for a newer release now. The server allows one real check a minute; the toast says what happened.
export function CheckNowButton() {
  const { toast } = useToast();
  const [pending, start] = useTransition();
  const check = () =>
    start(async () => {
      const result = await checkUpdatesAction();
      toast(result.ok ? checkToastText(result) : result.error);
    });
  return (
    <Button onClick={check} disabled={pending}>
      {pending ? "Checking…" : "Check now"}
    </Button>
  );
}
