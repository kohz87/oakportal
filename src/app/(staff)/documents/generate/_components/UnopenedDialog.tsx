import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { unopenedText } from "../_lib/unopened-text";
import type { UnopenedDocument } from "../_lib/use-sign-step";

const MOST = 6;

export interface UnopenedDialogProps {
  documents: readonly UnopenedDocument[] | null;
  /** The person goes to the first of them. */
  onLook: () => void;
  onSend: () => void;
}

// Asked once before documents go that this person did not have on the screen as they are now.
export function UnopenedDialog({ documents, onLook, onSend }: UnopenedDialogProps) {
  const all = documents ?? [];
  return (
    <ConfirmDialog open={all.length > 0} title={unopenedText(all.map(({ view }) => view))} confirmLabel="Send" cancelLabel="Look first" onConfirm={onSend} onCancel={onLook}>
      <ul>
        {all.slice(0, MOST).map(({ companyId, templateId, one, view }) => (
          <li key={companyId + "|" + templateId}>{one.title + (view === "new" ? "" : " (changed since you saw it)")}</li>
        ))}
        {all.length > MOST ? <li>{"and " + (all.length - MOST) + " more"}</li> : null}
      </ul>
    </ConfirmDialog>
  );
}
