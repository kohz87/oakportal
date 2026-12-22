import { Card } from "@/components/ui/Card";
import { ListRow } from "@/components/ui/ListRow";
import { formatDateTime } from "@/lib/time/format-date-time";
type ResponseHistoryEntry = { at: Date; who: string; summary: string };

// The History card: the audit entries for one response, newest first, with a line when older ones were left out. Each row says who did it and when, in Singapore time.
export function ResponseHistoryCard({ entries, cut = false }: { entries: readonly ResponseHistoryEntry[]; cut?: boolean }) {
  return (
    <Card id="history" title="History">
      {entries.length === 0 ? (
        <p className="mut">Nothing yet.</p>
      ) : (
        <div className="list">
          {entries.map((entry, index) => (
            <ListRow key={index} title={entry.summary} subtitle={entry.who + " · " + formatDateTime(entry.at)} />
          ))}
          {cut ? <p className="foot-note">Showing the latest {entries.length} entries. Older ones are in the audit log.</p> : null}
        </div>
      )}
    </Card>
  );
}
