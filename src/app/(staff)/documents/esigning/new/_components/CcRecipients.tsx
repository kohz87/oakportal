"use client";

import { useState } from "react";
import { Button } from "@/components/ui";
import type { WizardCopyRecipient } from "../_lib/wizard-types";
import { localId } from "../_lib/local-id";
import type { AlwaysCc } from "./use-always-cc";
import { AddCcDialog } from "./AddCcDialog";
import { CcRow } from "./CcRow";

export interface CcRecipientsProps {
  copyTo: WizardCopyRecipient[];
  alwaysCc: AlwaysCc;
  canSetAlwaysCc: boolean;
  /** Copies to CC are switched on for the envelope (the delivery settings). */
  copiesOn: boolean;
  onChange: (copyTo: WizardCopyRecipient[]) => void;
}

// The inset panel of people copied on this envelope: each can be marked Always CC (kept on the workspace list) or removed from this envelope,
// and Add CC recipient opens the dialog that adds more from Contacts or by email.
export function CcRecipients({ copyTo, alwaysCc, canSetAlwaysCc, copiesOn, onChange }: CcRecipientsProps) {
  const [adding, setAdding] = useState(false);

  function remove(id: string) {
    onChange(copyTo.filter((copy) => copy.id !== id));
  }

  // Everyone picked in the dialog joins the envelope at once; with the toggle on they are also saved to the workspace list.
  async function addPeople(people: { name: string; email: string }[], always: boolean) {
    onChange([...copyTo, ...people.map((person) => ({ id: localId(), name: person.name, email: person.email }))]);
    if (always && canSetAlwaysCc) await alwaysCc.setMany(people.map((person) => person.email), true);
  }

  return (
    <div className="esg-inset">
      {copyTo.length > 0 ? (
        <div className="list">
          {copyTo.map((copy) => (
            <CcRow
              key={copy.id}
              copy={copy}
              always={alwaysCc.has(copy.email)}
              busy={alwaysCc.busy !== null}
              canSetAlwaysCc={canSetAlwaysCc}
              onAlways={(on) => void alwaysCc.set(copy.email, on)}
              onRemove={() => remove(copy.id)}
            />
          ))}
        </div>
      ) : null}
      {copyTo.length > 0 ? <hr className="esg-rule" /> : null}
      <div>
        <Button size="sm" icon="plus" onClick={() => setAdding(true)}>
          Add CC recipient
        </Button>
      </div>
      {copyTo.length > 0 && !copiesOn ? <p className="foot-note esg-amber">Copies to CC are switched off, so these people get nothing.</p> : null}
      {alwaysCc.error ? <p className="form-error" role="alert">{alwaysCc.error}</p> : null}
      <AddCcDialog
        open={adding}
        copyTo={copyTo}
        canSetAlwaysCc={canSetAlwaysCc}
        saving={alwaysCc.busy !== null}
        onDone={addPeople}
        onClose={() => setAdding(false)}
      />
    </div>
  );
}
