import { formatRelativeDateTime } from "@/lib/time/format";
import { DELETED_KIND_LABEL, type DeletedKind } from "@/server/recycle-bin/deleted-kinds";
import type { DeletedListItem } from "@/server/recycle-bin/list-deleted-items";

export interface BinRowView {
  key: string;
  kind: DeletedKind;
  id: string;
  label: string;
  typeLabel: string;
  deletedBy: string;
  deleted: string;
}

// One bin row as the table shows it.
export function toBinRowView(item: DeletedListItem): BinRowView {
  return {
    key: item.kind + ":" + item.id,
    kind: item.kind,
    id: item.id,
    label: item.label,
    typeLabel: DELETED_KIND_LABEL[item.kind],
    deletedBy: item.deletedByName ?? "—",
    deleted: formatRelativeDateTime(item.deletedAt),
  };
}
