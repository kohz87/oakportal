"use client";

import { useState } from "react";
import { Button, Card, EmptyState } from "@/components/ui";
import type { SignerSource } from "../_lib/signer-source-types";
import { SignerPersonRow } from "./SignerPersonRow";

export interface OfficerSourcesCardProps {
  companyName: string | null;
  /** The company's officers, one row a person. */
  people: SignerSource[];
  status: "loading" | "done" | "failed";
  isAdded: (source: SignerSource) => boolean;
  /** Adds several at once; returns a line for each person left out. */
  onAddAll: (sources: SignerSource[]) => string[];
  /** Adds a person; a returned sentence says why they were not added. */
  onAdd: (source: SignerSource) => string | void;
}

// The company's current officers, with their posts and the email from their linked contact. "Add everyone" adds those not added yet.
export function OfficerSourcesCard({ companyName, people, status, isAdded, onAddAll, onAdd }: OfficerSourcesCardProps) {
  const [skipped, setSkipped] = useState<string[]>([]);
  const waiting = people.filter((person) => !isAdded(person));
  return (
    <Card
      title={"People at " + (companyName ?? "this company")}
      subtitle="Officers on record, with their email from Contacts"
      actions={
        <Button size="sm" icon="plus" disabled={status !== "done" || waiting.length === 0} onClick={() => setSkipped(onAddAll(waiting))}>
          Add everyone
        </Button>
      }
    >
      {skipped.map((line) => (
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
      {status === "done" && people.length === 0 ? <EmptyState title="No officers on record" /> : null}
      {status === "done" ? (
        <div className="list">
          {people.map((person) => (
            <SignerPersonRow key={person.key} person={person} showRole added={isAdded(person)} onAdd={onAdd} />
          ))}
        </div>
      ) : null}
    </Card>
  );
}
