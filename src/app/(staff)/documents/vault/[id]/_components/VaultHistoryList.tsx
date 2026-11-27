import { formatDateTime } from "@/lib/time/format";
import type { VaultHistoryView } from "@/server/vault/load-vault-history";
import { VAULT_UPLOAD_SOURCES } from "@/server/vault/vault-constants";
import { vaultEventLabel } from "../../_lib/vault-event-label";

export interface VaultHistoryListProps {
  history: VaultHistoryView[];
}

// Every change to the document, newest first. An upload's reason is its source key, so it is not shown.
export function VaultHistoryList({ history }: VaultHistoryListProps) {
  if (history.length === 0) return <p className="mut">No history yet.</p>;
  return (
    <div className="list">
      {history.map((event) => {
        const reason = event.reason && !(VAULT_UPLOAD_SOURCES as readonly string[]).includes(event.reason) ? event.reason : null;
        return (
          <div key={event.id} className="li">
            <span className="a">
              <b>{vaultEventLabel(event.eventType)}</b>
              <span>
                {formatDateTime(event.createdAt)} · {event.actorName}
                {reason ? " · " + reason : ""}
              </span>
            </span>
          </div>
        );
      })}
    </div>
  );
}
