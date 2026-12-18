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

// The people copied on this envelope: each can be marked Always CC (kept on the workspace list), removed from this envelope, or added from Contacts or by email.
export function CcRecipients({ copyTo, alwaysCc, canSetAlwaysCc, copiesOn, onChange }: CcRecipientsProps) {
  const [adding, setAdding] = useState(false);

  function remove(id: string) {
    onChange(copyTo.filter((copy) => copy.id !== id));
  }

  function addPerson(person: { name: string; email: string }, always: boolean) {
    onChange([...copyTo, { id: localId(), name: person.name, email: person.email }]);
    if (always) void alwaysCc.set(person.email, true);
  }

  return (
    <div className="stack">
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
      <div>
        <Button size="sm" icon="plus" aria-label="Add someone to CC" onClick={() => setAdding(true)}>
          Add
        </Button>
      </div>
      {copyTo.length > 0 ? <p className="foot-note">Always CC puts a person on every new envelope until you switch it off.</p> : null}
      {copyTo.length > 0 && !canSetAlwaysCc ? <p className="foot-note">Only people who can change workspace settings can set Always CC.</p> : null}
      {copyTo.length > 0 && !copiesOn ? <p className="foot-note esg-amber">Copies to CC are switched off, so these people get nothing.</p> : null}
      {alwaysCc.error ? <p className="form-error" role="alert">{alwaysCc.error}</p> : null}
      <AddCcDialog
        open={adding}
        copyTo={copyTo}
        canSetAlwaysCc={canSetAlwaysCc}
        saving={alwaysCc.busy !== null}
        error={alwaysCc.error}
        onAdd={addPerson}
        onClose={() => setAdding(false)}
      />
    </div>
  );
}
