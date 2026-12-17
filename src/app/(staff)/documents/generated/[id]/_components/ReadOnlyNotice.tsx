import { ButtonLink, Card } from "@/components/ui";
import { UnlockForm } from "./UnlockForm";

// Shown in place of the editor when the document is not a draft. A finalised one is unlocked here; an archived one is unarchived first.
export function ReadOnlyNotice({ documentId, status, signed }: { documentId: string; status: string; signed: boolean }) {
  if (status === "ARCHIVED") {
    return (
      <Card title="Unarchive it first" subtitle="Archived documents are read-only.">
        <ButtonLink href={"/documents/generated/" + documentId} variant="primary">
          Back to document
        </ButtonLink>
      </Card>
    );
  }
  const why = signed ? "Signed documents are read-only." : "Finalized documents are read-only.";
  return (
    <Card title="Unlock to edit" subtitle={why + " Unlocking puts it back to draft; the reason is kept in the audit log."}>
      <UnlockForm documentId={documentId} />
    </Card>
  );
}
