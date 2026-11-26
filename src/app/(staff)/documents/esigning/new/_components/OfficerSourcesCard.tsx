"use client";

import { useEffect, useState } from "react";
import { Button, Card, EmptyState } from "@/components/ui";
import type { SignerSource } from "../_lib/signer-source-types";
import { loadSignerSourcesAction } from "../actions/load-signer-sources-action";

export interface OfficerSourcesCardProps {
  companyId: string;
  companyName: string | null;
  isAdded: (source: SignerSource) => boolean;
  onAdd: (source: SignerSource) => void;
}

// The company's current officers, with the email from their linked contact.
export function OfficerSourcesCard({ companyId, companyName, isAdded, onAdd }: OfficerSourcesCardProps) {
  const [officers, setOfficers] = useState<SignerSource[]>([]);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let cancelled = false;
    loadSignerSourcesAction({ companyId, query: "" }).then((result) => {
      if (cancelled) return;
      if (result.ok) setOfficers(result.officers);
      else setFailed(true);
    });
    return () => {
      cancelled = true;
    };
  }, [companyId]);
  return (
    <Card title={"People at " + (companyName ?? "this company")} subtitle="Officers on record, with their email from Contacts">
      {failed ? <EmptyState title="The officers could not be loaded" /> : null}
      {!failed && officers.length === 0 ? <EmptyState title="No officers on record" /> : null}
      <div className="list">
        {officers.map((officer) => (
          <div key={officer.key} className="li">
            <span className="a">
              <b>{officer.name}</b>
              <span>{officer.role + " · " + (officer.email || "no email on file")}</span>
            </span>
            {isAdded(officer) ? (
              <Button size="sm" icon="check" disabled>
                Added
              </Button>
            ) : (
              <Button size="sm" icon="plus" onClick={() => onAdd(officer)}>
                Add as signer
              </Button>
            )}
          </div>
        ))}
      </div>
    </Card>
  );
}
