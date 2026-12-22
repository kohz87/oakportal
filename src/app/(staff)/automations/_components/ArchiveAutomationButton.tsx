"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui";
import type { ActionResult } from "../../_shared/action-result";
import { FormError } from "../../_shared/FormError";
import { archiveAutomationAction } from "../actions/archive-automation-action";

// Archives an automation after a second click. Its history stays; it stops running, and steps still open go to Needs attention.
export function ArchiveAutomationButton({ automationId }: { automationId: string }) {
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const [state, formAction, pending] = useActionState<ActionResult | null, FormData>(archiveAutomationAction, null);
  useEffect(() => {
    if (state && state.ok) router.push("/automations");
  }, [state, router]);
  if (!asking) {
    return (
      <Button variant="ghost" onClick={() => setAsking(true)}>
        Archive
      </Button>
    );
  }
  return (
    <form action={formAction} className="stack">
      <input type="hidden" name="automationId" value={automationId} />
      <p>Archive this automation? Its history stays. It stops running, and steps still open go to Needs attention.</p>
      <div className="row-center">
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? "Archiving…" : "Yes, archive"}
        </Button>
        <Button variant="ghost" onClick={() => setAsking(false)}>
          Cancel
        </Button>
      </div>
      <FormError state={state} />
    </form>
  );
}
