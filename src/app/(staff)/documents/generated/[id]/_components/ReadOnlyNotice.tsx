import { Card } from "@/components/ui";
import { UnlockForm } from "./UnlockForm";

// Shown in place of the editor when the document is not a draft. Finalized documents use the existing unlock form.
export function ReadOnlyNotice({ documentId, status, signed }: { documentId: string; status: string; signed: boolean }) {
  const canUnlock = status === "FINALIZED";
  const why = signed
    ? "Signed documents are read-only."
    : status === "ARCHIVED"
      ? "Archived documents are read-only. Unarchive it first."
      : "Finalized documents are read-only.";
  return (
    <Card title="Unlock to edit" subtitle={why + (canUnlock ? " Unlocking puts it back to draft; the reason is kept in the audit log." : "")}>
      {canUnlock ? <UnlockForm documentId={documentId} /> : null}
    </Card>
  );
}
