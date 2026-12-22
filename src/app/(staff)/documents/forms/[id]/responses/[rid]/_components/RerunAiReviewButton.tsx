"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui";
import type { ActionResult } from "@/app/(staff)/_shared/action-result";
import { FormError } from "@/app/(staff)/_shared/FormError";
import { rerunAiReviewAction } from "@/app/(staff)/automations/actions/rerun-ai-review-action";

export interface RerunAiReviewButtonProps {
  submissionId: string;
}

// Asks the form's AI review automation to review this response again. Shown only when such an automation is on and the person may do it.
// The new review appears on the response once the runner has done it (a minute or so).
export function RerunAiReviewButton({ submissionId }: RerunAiReviewButtonProps) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState<ActionResult | null, FormData>(rerunAiReviewAction, null);
  useEffect(() => {
    if (state && state.ok) router.refresh();
  }, [state, router]);
  return (
    <form action={formAction} className="stack">
      <input type="hidden" name="submissionId" value={submissionId} />
      <p className="foot-note">Runs the form&apos;s AI review automation on this response again. The new review appears here in about a minute.</p>
      <div>
        <Button type="submit" size="sm" disabled={pending}>
          {pending ? "Asking…" : "Re-run AI review"}
        </Button>
      </div>
      <FormError state={state} />
    </form>
  );
}
