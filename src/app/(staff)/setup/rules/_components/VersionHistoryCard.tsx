import { Card, EmptyState, ListRow, Pill } from "@/components/ui";
import { formatDate } from "@/lib/time/format";

export interface VersionHistoryCardProps {
  versions: { id: string; version: number; state: string; publishedAt: Date | null }[];
}

// Every version of the rule, newest first. Published versions cannot be changed.
export function VersionHistoryCard({ versions }: VersionHistoryCardProps) {
  return (
    <Card title="Revision history" subtitle="Published versions are locked">
      {versions.length === 0 ? (
        <EmptyState title="No versions yet" />
      ) : (
        <div className="list">
          {versions.map((version) => {
            const isDraft = version.state === "DRAFT";
            return (
              <ListRow
                key={version.id}
                title={isDraft ? "Draft" : "Version " + version.version}
                subtitle={version.publishedAt ? "Published " + formatDate(version.publishedAt) : "Not published yet"}
                right={<Pill tone={isDraft ? "amber" : "green"}>{isDraft ? "Draft" : "Published"}</Pill>}
              />
            );
          })}
        </div>
      )}
    </Card>
  );
}
