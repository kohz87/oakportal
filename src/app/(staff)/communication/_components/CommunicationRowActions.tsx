"use client";

import { useCallback, useState } from "react";
import { Button, Dialog, KeyValue } from "@/components/ui";
import { ConfirmActionButton } from "../../_shared/ConfirmActionButton";
import { removeCommunicationAction } from "../actions/remove-communication-action";
import type { CommunicationRow } from "../_lib/to-communication-rows";
import { EditCommunicationForm } from "./EditCommunicationForm";

export interface CommunicationRowActionsProps {
  row: CommunicationRow;
  canEdit: boolean;
  canRemove: boolean;
  /** Show the company line in the Open view (not on a company's own page). */
  showCompany: boolean;
}

// The buttons at the end of a call, meeting or note: Open shows all of it, Edit changes it, Remove deletes it after asking.
// A message from the mailbox only opens: it is a record of what was sent.
export function CommunicationRowActions({ row, canEdit, canRemove, showCompany }: CommunicationRowActionsProps) {
  const [dialog, setDialog] = useState<"open" | "edit" | null>(null);
  const close = useCallback(() => setDialog(null), []);
  return (
    <span className="row-acts">
      <Button size="sm" variant="ghost" onClick={() => setDialog("open")}>Open</Button>
      {row.manual && canEdit ? <Button size="sm" variant="ghost" onClick={() => setDialog("edit")}>Edit</Button> : null}
      {row.manual && canRemove ? (
        <ConfirmActionButton
          label="Remove"
          action={removeCommunicationAction}
          fields={{ communicationId: row.id }}
          variant="ghost"
          size="sm"
          title="Remove this entry?"
          confirmLabel="Remove"
          doneMessage="Entry removed"
          danger
        >
          <p>{"The " + row.channel.toLowerCase() + " logged on " + row.when + " is removed from the log. The audit history keeps who logged it, when, the channel and subject, but not the notes."}</p>
        </ConfirmActionButton>
      ) : null}
      <Dialog open={dialog === "open"} onClose={close} label={row.channel + " details"}>
        <h2>{row.subject || row.channel}</h2>
        <KeyValue
          pairs={[
            ["Channel", row.channel + " · " + row.direction],
            ...(showCompany ? [["Company", row.companyName] as const] : []),
            ["Logged by", row.loggedBy],
            ["When", row.when],
            ...(row.editedBy ? [["Edited", row.editedBy] as const] : []),
            ["Notes", <span key="body" style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{row.body}</span>],
          ]}
        />
        <div className="acts end dlg-foot">
          <Button onClick={close}>Close</Button>
        </div>
      </Dialog>
      <Dialog open={dialog === "edit"} onClose={close} label="Edit entry">
        <h2>Edit entry</h2>
        <EditCommunicationForm row={row} onDone={close} />
      </Dialog>
    </span>
  );
}
