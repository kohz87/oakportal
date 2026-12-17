"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Button } from "@/components/ui";
import type { SignerSource } from "../_lib/signer-source-types";

export interface SignerPersonRowProps {
  person: SignerSource;
  showRole: boolean;
  added: boolean;
  /** A returned sentence says why the person was not added. */
  onAdd: (person: SignerSource) => string | void;
  /** The Pin button, for a person from Contacts. */
  pin?: ReactNode;
}

// One person from Contacts, the company's people or the pinned list: name, posts, email if known, and Add. An email is given later, on the signer.
export function SignerPersonRow({ person, showRole, added, onAdd, pin }: SignerPersonRowProps) {
  const [refusal, setRefusal] = useState<string | null>(null);
  // A refusal belongs to the state it was said in: it goes once the person is added another way.
  useEffect(() => {
    if (added) setRefusal(null);
  }, [added]);
  const line = [showRole ? (person.posts ?? person.role) : "", person.email.trim()].filter((part) => part !== "").join(" · ");
  return (
    <div className="li esg-wrap-row">
      <span className="a">
        <b>{person.name}</b>
        {line ? <span>{line}</span> : null}
        {refusal && !added ? (
          <span className="form-error" role="alert">
            {refusal}
          </span>
        ) : null}
      </span>
      <span className="esg-row-acts">
        {pin}
        {added ? (
          <Button size="sm" icon="check" disabled>
            Added
          </Button>
        ) : (
          <Button size="sm" icon="plus" aria-label={"Add " + person.name + " as signer"} onClick={() => setRefusal(onAdd(person) || null)}>
            Add
          </Button>
        )}
      </span>
    </div>
  );
}
