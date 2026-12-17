"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui";
import type { ActionState } from "../../../../_shared/action-result";
import { FormError } from "../../../../_shared/FormError";
import { actionFailureText } from "../../../../_shared/action-failure-text";
import { useToastedAction } from "../../../../_shared/use-toasted-action";
import { archiveGeneratedAction } from "../actions/archive-generated-action";
import { unarchiveGeneratedAction } from "../actions/unarchive-generated-action";

// Archive hides the document from the default list; Unarchive puts it back with its earlier status.
export function ArchiveToggleForm({ documentId, archived, primary }: { documentId: string; archived: boolean; primary?: boolean }) {
  const toasted = useToastedAction(archived ? unarchiveGeneratedAction : archiveGeneratedAction, actionFailureText);
  const [state, formAction, pending] = useActionState<ActionState, FormData>(toasted, null);
  return (
    <form action={formAction} className="stack">
      <input type="hidden" name="documentId" value={documentId} />
      <Button type="submit" variant={primary ? "primary" : "default"} icon="inbox" disabled={pending}>
        {archived ? "Unarchive" : "Archive"}
      </Button>
      <FormError state={state} />
    </form>
  );
}
