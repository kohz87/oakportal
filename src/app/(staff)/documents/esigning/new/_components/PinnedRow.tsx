"use client";

import { useEffect, useState } from "react";
import { Button, Icon, MoreMenu } from "@/components/ui";
import type { SignerSource } from "../_lib/signer-source-types";

export interface PinnedRowProps {
  person: SignerSource;
  /** Already a signer on this envelope. */
  added: boolean;
  /** This person's pin is being saved. */
  busy: boolean;
  /** Adds the person; a returned sentence says why not. */
  onAdd: (person: SignerSource) => string | void;
  onUnpin: (person: SignerSource) => void;
}

// One pinned person: name and email, a plus to add them as a signer (a check mark once added), and a More menu holding Unpin.
export function PinnedRow({ person, added, busy, onAdd, onUnpin }: PinnedRowProps) {
  const [refusal, setRefusal] = useState<string | null>(null);
  // A refusal belongs to the state it was said in: it goes once the person is added another way.
  useEffect(() => {
    if (added) setRefusal(null);
  }, [added]);
  const name = person.name;
  const email = person.email.trim();
  return (
    <div className="li esg-pin-row">
      <span className="a">
        <b>{name}</b>
        {email ? <span>{email}</span> : null}
        {refusal && !added ? (
          <span className="form-error" role="alert">
            {refusal}
          </span>
        ) : null}
      </span>
      <span className="esg-row-acts">
        {added ? (
          <span role="img" aria-label={name + " is already a signer"} className="esg-pin-added">
            <Icon name="check" size={16} />
          </span>
        ) : (
          <Button
            size="sm"
            icon="plus"
            className="esg-pin-add"
            aria-label={"Add " + name + " as a signer"}
            onClick={() => setRefusal(onAdd(person) || null)}
          />
        )}
        <MoreMenu label={"More for " + name}>
          {(close) => (
            <button
              type="button"
              aria-disabled={busy || undefined}
              onClick={() => {
                close();
                if (!busy) onUnpin(person);
              }}
            >
              Unpin
            </button>
          )}
        </MoreMenu>
      </span>
    </div>
  );
}
