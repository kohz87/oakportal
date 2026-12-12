"use client";

import { useEffect, useState } from "react";
import { Button, Card, EmptyState } from "@/components/ui";
import { patchLinkedOfficer } from "../_lib/patch-linked-officer";
import type { SignerSource } from "../_lib/signer-source-types";
import { splitHeldPeople } from "../_lib/split-held-people";
import { loadSignerSourcesAction } from "../actions/load-signer-sources-action";
import { SignerPersonRow } from "./SignerPersonRow";

export interface OfficerSourcesCardProps {
  companyId: string;
  companyName: string | null;
  isAdded: (source: SignerSource) => boolean;
  whyNot: (source: SignerSource) => string | null;
  /** Adds several at once; returns a line for each person left out. */
  onAddAll: (sources: SignerSource[]) => string[];
  /** Adds a person; a returned sentence says why they were not added. */
  onAdd: (source: SignerSource) => string | void;
  onPending?: (key: string, pending: boolean) => void;
  canLinkOfficer?: boolean;
  signerContactIds?: string[];
}

// The company's current officers, with the email from their linked contact. "Add everyone" adds those not added yet.
export function OfficerSourcesCard({ companyId, companyName, isAdded, whyNot, onAddAll, onAdd, onPending, canLinkOfficer, signerContactIds }: OfficerSourcesCardProps) {
  const [skipped, setSkipped] = useState<string[]>([]);
  const [officers, setOfficers] = useState<SignerSource[]>([]);
  // Rows with an email typed and not added, and the lines for those the last "Add everyone" left out.
  const [typedKeys, setTypedKeys] = useState<string[]>([]);
  const [held, setHeld] = useState<string[]>([]);
  const [status, setStatus] = useState<"loading" | "done" | "failed">("loading");
  useEffect(() => {
    let cancelled = false;
    setStatus("loading");
    loadSignerSourcesAction({ companyId, query: "" })
      .then((result) => {
        if (cancelled) return;
        if (result.ok) setOfficers(result.officers);
        setStatus(result.ok ? "done" : "failed");
      })
      .catch(() => {
        if (!cancelled) setStatus("failed");
      });
    return () => {
      cancelled = true;
    };
  }, [companyId]);
  const waiting = officers.filter((officer) => !isAdded(officer));
  const add = (source: SignerSource) => {
    setOfficers((previous) => patchLinkedOfficer(previous, source));
    return onAdd(source);
  };
  const addEveryone = () => {
    const split = splitHeldPeople(waiting, typedKeys);
    setHeld(waiting.filter((officer) => typedKeys.includes(officer.key)).map((officer) => officer.key));
    setSkipped(onAddAll(split.ready));
  };
  const rowPending = (key: string, pending: boolean) => {
    setTypedKeys((previous) => (pending ? [...previous.filter((item) => item !== key), key] : previous.filter((item) => item !== key)));
    // A row emptied or added is no longer held, so typing in it again does not bring its line back.
    if (!pending) setHeld((previous) => previous.filter((item) => item !== key));
    onPending?.("person:" + key, pending);
  };
  // A line stays only while that row still holds what was typed.
  const stillHeld = splitHeldPeople(waiting, typedKeys.filter((key) => held.includes(key))).held;
  return (
    <Card
      title={"People at " + (companyName ?? "this company")}
      subtitle="Officers on record, with their email from Contacts"
      actions={
        <Button size="sm" icon="plus" disabled={status !== "done" || waiting.length === 0} onClick={addEveryone}>
          Add everyone
        </Button>
      }
    >
      {[...skipped, ...stillHeld].map((line) => (
        <p key={line} className="foot-note esg-amber" role="status">
          {line}
        </p>
      ))}
      {status === "loading" ? (
        <p className="foot-note" role="status">
          Loading people…
        </p>
      ) : null}
      {status === "failed" ? <EmptyState title="The officers could not be loaded" /> : null}
      {status === "done" && officers.length === 0 ? <EmptyState title="No officers on record" /> : null}
      {status === "done" ? (
        <div className="list">
          {officers.map((officer) => (
            <SignerPersonRow
              key={officer.key}
              person={officer}
              showRole
              added={isAdded(officer)}
              whyNot={whyNot}
              onAdd={add}
              canLinkOfficer={canLinkOfficer}
              signerContactIds={signerContactIds}
              onPending={(pending) => rowPending(officer.key, pending)}
            />
          ))}
        </div>
      ) : null}
    </Card>
  );
}
