"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui";
import type { ActionState } from "../../../../_shared/action-result";
import { FormError } from "../../../../_shared/FormError";
import { archiveGeneratedAction } from "../actions/archive-generated-action";
import { unarchiveGeneratedAction } from "../actions/unarchive-generated-action";

// Archive hides the document from the default list; Unarchive puts it back with its earlier status.
export function ArchiveToggleForm({ documentId, archived }: { documentId: string; archived: boolean }) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    archived ? unarchiveGeneratedAction : archiveGeneratedAction,
    null,
  );
  return (
    <form action={formAction} className="stack">
      <input type="hidden" name="documentId" value={documentId} />
      <Button type="submit" icon="inbox" disabled={pending}>
        {archived ? "Unarchive" : "Archive"}
      </Button>
      <FormError state={state} />
    </form>
  );
}
