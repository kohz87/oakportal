import type { Ctx } from "@/lib/ctx/types";
import { loadUserNames } from "@/lib/workspace/load-user-names";
import { hasPermission } from "@/lib/permissions/has-permission";
import { requirePermission } from "@/lib/permissions/require-permission";
import type { DeletedItem } from "./deleted-item";
import { countDeletedKind } from "./count-deleted-kind";
import { DELETED_KIND_RESOURCE, DELETED_KINDS, type DeletedKind } from "./deleted-kinds";
import { DELETED_LOADERS } from "./deleted-loaders";
import { loadDeletedBy } from "./load-deleted-by";

export interface DeletedListItem extends DeletedItem {
  deletedByName: string | null;
}

export interface DeletedList {
  items: DeletedListItem[];
  counts: Record<DeletedKind, number>;
  visible: DeletedKind[];
  /** The kinds with more records in the bin than the list holds (the oldest are left out). */
  cutKinds: DeletedKind[];
}

// The newest records in the bin that this person may see (up to BIN_LIST_LIMIT of each kind), newest deletion first. A kind is listed only when the role can read
// its module, so the bin never shows a record the person could not open.
export async function listDeletedItems(ctx: Ctx): Promise<DeletedList> {
  await requirePermission(ctx, "bin", "read");
  const visible: DeletedKind[] = [];
  for (const kind of DELETED_KINDS) {
    if (await hasPermission(ctx, DELETED_KIND_RESOURCE[kind], "read")) visible.push(kind);
  }
  const groups = await Promise.all(visible.map((kind) => DELETED_LOADERS[kind](ctx)));
  const found = groups.flat();
  const names = await loadUserNames(ctx, found.flatMap((item) => (item.deletedById ? [item.deletedById] : [])));
  // Only vault rows record who deleted them; the other kinds are named from the audit trail.
  const deletedBy = await loadDeletedBy(ctx, found.filter((item) => item.kind !== "vault"));
  const items = found
    .map((item) => ({ ...item, deletedByName: item.deletedById ? (names.get(item.deletedById) ?? null) : (deletedBy.get(item.kind + ":" + item.id) ?? null) }))
    .sort((a, b) => b.deletedAt.getTime() - a.deletedAt.getTime());
  // The tiles count every record in the bin, not only the ones loaded.
  const counts = Object.fromEntries(DELETED_KINDS.map((kind) => [kind, 0])) as Record<DeletedKind, number>;
  const totals = await Promise.all(visible.map((kind) => countDeletedKind(ctx, kind)));
  visible.forEach((kind, index) => {
    counts[kind] = totals[index];
  });
  const cutKinds = visible.filter((kind) => counts[kind] > items.filter((item) => item.kind === kind).length);
  return { items, counts, visible, cutKinds };
}
