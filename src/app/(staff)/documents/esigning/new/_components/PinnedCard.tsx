"use client";

import { Button, Card } from "@/components/ui";
import type { SignerSource } from "../_lib/signer-source-types";
import { PinToggle } from "./PinToggle";
import { SignerPersonRow } from "./SignerPersonRow";

export interface PinnedCardProps {
  pinned: SignerSource[];
  status: "loading" | "done" | "failed";
  busyId: string | null;
  error: string | null;
  isAdded: (source: SignerSource) => boolean;
  /** Adds a pinned person as a signer; a returned sentence says why they were not added. */
  onAdd: (source: SignerSource) => string | void;
  onUnpin: (contactId: string) => void;
  /** Loads the list again after it could not be loaded. */
  onRetry: () => void;
}

// The people pinned for quick selection, one click to add each. Unpin takes someone off the list for everyone in the workspace.
export function PinnedCard({ pinned, status, busyId, error, isAdded, onAdd, onUnpin, onRetry }: PinnedCardProps) {
  return (
    <Card title="Pinned" subtitle="Signers the firm uses often, pinned for the whole workspace">
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
      {status === "loading" ? (
        <p className="foot-note" role="status">
          Loading pinned people…
        </p>
      ) : null}
      {status === "failed" ? (
        <>
          <p className="form-error" role="alert">
            The pinned people could not be loaded.
          </p>
          <div className="acts">
            <Button size="sm" onClick={onRetry}>
              Try again
            </Button>
          </div>
        </>
      ) : null}
      {status === "done" && pinned.length === 0 ? <p className="foot-note">No one pinned yet. Use Pin on a contact or a signer.</p> : null}
      {status === "done" && pinned.length > 0 ? (
        <div className="list">
          {pinned.map((person) => (
            <SignerPersonRow
              key={person.key}
              person={person}
              showRole={false}
              added={isAdded(person)}
              onAdd={onAdd}
              pin={
                <PinToggle
                  name={person.name}
                  pinned
                  disabledReason={null}
                  busy={busyId === person.contactId}
                  onToggle={() => {
                    if (person.contactId !== null) onUnpin(person.contactId);
                  }}
                />
              }
            />
          ))}
        </div>
      ) : null}
    </Card>
  );
}
