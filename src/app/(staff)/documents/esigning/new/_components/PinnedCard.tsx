"use client";

import { Button, Card, Icon, InfoTip } from "@/components/ui";
import type { SignerSource } from "../_lib/signer-source-types";
import { PinnedRow } from "./PinnedRow";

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

// The people pinned for quick selection, one click to add each. Unpin (in each row's More menu) takes someone off the list for everyone in
// the workspace. The header holds a pin icon, the count and an (i) that says what pinned signers are.
export function PinnedCard({ pinned, status, busyId, error, isAdded, onAdd, onUnpin, onRetry }: PinnedCardProps) {
  return (
    <Card
      className="esg-pin-card"
      title={
        <span className="esg-pin-title">
          <Icon name="pin" size={16} />
          Pinned signers
          {status === "done" ? <span className="esg-pin-count">{pinned.length}</span> : null}
        </span>
      }
      actions={<InfoTip label="About pinned signers">Signers the firm uses often, pinned for the whole workspace</InfoTip>}
    >
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
      {status === "loading" ? (
        <p className="foot-note" role="status">
          Loading pinned signers…
        </p>
      ) : null}
      {status === "failed" ? (
        <>
          <p className="form-error" role="alert">
            The pinned signers could not be loaded.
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
            <PinnedRow
              key={person.key}
              person={person}
              added={isAdded(person)}
              busy={busyId === person.contactId}
              onAdd={onAdd}
              onUnpin={(who) => {
                if (who.contactId !== null) onUnpin(who.contactId);
              }}
            />
          ))}
        </div>
      ) : null}
    </Card>
  );
}
