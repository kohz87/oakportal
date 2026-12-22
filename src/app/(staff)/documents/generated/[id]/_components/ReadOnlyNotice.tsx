import { Card } from "@/components/ui";
import { UnlockForm } from "./UnlockForm";

// Shown in place of the editor when the document is not a draft. A finalised one is unlocked here; an archived one is unarchived first.
export function ReadOnlyNotice({ documentId, status, signed }: { documentId: string; status: string; signed: boolean }) {
  if (status === "ARCHIVED") {
    return (
      <Card title="Unarchive it first" subtitle="Archived documents are read-only.">
        <p>Unarchive the document from its own page to edit it.</p>
      </Card>
    );
  }
  const why = signed ? "Signed documents are read-only." : "Finalised documents are read-only.";
  return (
    <Card title="Unlock to edit" subtitle={why + " Unlocking puts it back to draft; the reason is kept in the audit log."}>
      <UnlockForm documentId={documentId} />
    </Card>
  );
}
