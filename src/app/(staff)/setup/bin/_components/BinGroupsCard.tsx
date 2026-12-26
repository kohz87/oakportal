import { Card, ListRow } from "@/components/ui";
import { formatRelativeDateTime } from "@/lib/time/format";
import type { BinGroup } from "@/server/recycle-bin/list-bin-groups";
import { recordsText } from "@/lib/templates/clear/records-text";
import { RestoreGroupButton } from "./RestoreGroupButton";

// The templates and sections that went to the recycle bin together, each group with one button that brings all of it back. Nothing when there is none.
export function BinGroupsCard({ groups }: { groups: readonly BinGroup[] }) {
  if (groups.length === 0) return null;
  return (
    <Card title="Moved together" subtitle="Restore them all at once, or one by one in the list below">
      <div className="list">
        {groups.map((group) => (
          <ListRow
            key={group.id}
            title={recordsText(group.templates, group.sections)}
            subtitle={(group.cleared ? "Remove all but… · " : "") + group.deletedByName + " · " + formatRelativeDateTime(group.deletedAt)}
            right={<RestoreGroupButton groupId={group.id} what={recordsText(group.templates, group.sections)} />}
          />
        ))}
      </div>
    </Card>
  );
}
