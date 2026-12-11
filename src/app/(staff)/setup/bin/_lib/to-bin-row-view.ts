import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";
import { formatRelativeDateTime } from "@/lib/time/format";
import { DELETED_KIND_LABEL, type DeletedKind } from "@/server/recycle-bin/deleted-kinds";
import type { DeletedListItem } from "@/server/recycle-bin/list-deleted-items";

export interface BinRowView {
  key: string;
  kind: DeletedKind;
  id: string;
  label: string;
  /** The second line: what tells same-named records apart, and why it was deleted. */
  detail: string | null;
  typeLabel: string;
  deletedBy: string;
  deleted: string;
  /** The time as a number, so Deleted sorts by time and not by the words shown. */
  deletedAtMs: number;
}

// One bin row as the table shows it.
export function toBinRowView(item: DeletedListItem): BinRowView {
  return {
    key: item.kind + ":" + item.id,
    kind: item.kind,
    id: item.id,
    label: item.label,
    // Reasons are free text, so ID numbers typed into them are masked.
    detail: maskIdText([item.detail, item.reason ? "Reason: " + item.reason : null].filter(Boolean).join(" · ")) || null,
    typeLabel: DELETED_KIND_LABEL[item.kind],
    deletedBy: item.deletedByName ?? "—",
    deleted: formatRelativeDateTime(item.deletedAt),
    deletedAtMs: item.deletedAt.getTime(),
  };
}
