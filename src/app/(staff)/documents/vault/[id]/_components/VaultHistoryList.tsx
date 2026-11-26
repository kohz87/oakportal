import { formatDateTime } from "@/lib/time/format";
import type { VaultHistoryView } from "@/server/vault/load-vault-history";
import { vaultEventLabel } from "../../_lib/vault-event-label";

export interface VaultHistoryListProps {
  history: VaultHistoryView[];
}

// Every change to the document, newest first.
export function VaultHistoryList({ history }: VaultHistoryListProps) {
  if (history.length === 0) return <p className="mut">No history yet.</p>;
  return (
    <div className="list">
      {history.map((event) => (
        <div key={event.id} className="li">
          <span className="a">
            <b>{vaultEventLabel(event.eventType)}</b>
            <span>
              {formatDateTime(event.createdAt)} · {event.actorName}
              {event.reason ? " · " + event.reason : ""}
            </span>
          </span>
        </div>
      ))}
    </div>
  );
}
