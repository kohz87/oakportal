import { formatDateTime } from "@/lib/time/format";
import type { VaultHistoryView } from "@/server/vault/load-vault-history";
import { VAULT_HISTORY_LIMIT, VAULT_UPLOAD_SOURCES } from "@/server/vault/vault-constants";
import { vaultEventLabel } from "../../_lib/vault-event-label";

export interface VaultHistoryListProps {
  history: VaultHistoryView[];
  /** Older entries were left out. */
  cut?: boolean;
}

// Every change to the document, newest first. An upload's reason is its source key, so it is not shown.
export function VaultHistoryList({ history, cut = false }: VaultHistoryListProps) {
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
      {cut ? <p className="foot-note">Showing the latest {VAULT_HISTORY_LIMIT} entries. Older ones are kept but not listed here.</p> : null}
    </div>
  );
}
