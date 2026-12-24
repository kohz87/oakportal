import type { Ctx } from "@/lib/ctx/types";
import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";
import type { ProposalLinePart } from "./proposal-line";
import { REF_NOUNS, type ProposalRef, type RefKind } from "./ref-kind";
import { REF_READERS } from "./ref-readers";

// The names behind the ids of any number of proposals, as this person may see them: one query for each kind of record, in this workspace
// only. A record that is gone, or that the person may not open, says so and gives no name. Returns the part to show for a ref.
export async function loadRefParts(ctx: Ctx, refs: readonly ProposalRef[]): Promise<(ref: ProposalRef) => ProposalLinePart> {
  const ids = new Map<RefKind, Set<string>>();
  for (const ref of refs) ids.set(ref.kind, (ids.get(ref.kind) ?? new Set()).add(ref.id));
  const read = new Map<RefKind, Map<string, string> | null>();
  await Promise.all(
    [...ids].map(async ([kind, wanted]) => {
      const reader = REF_READERS[kind];
      const allowed = reader.resource === null || (await hasPermission(ctx, reader.resource, "read"));
      read.set(kind, allowed ? new Map((await reader.read(ctx, getScopedDb(ctx), [...wanted])).map((row) => [row.id, row.name])) : null);
    }),
  );
  return ({ kind, id }) => {
    const names = read.get(kind);
    if (!names) return { text: REF_NOUNS[kind] + " you do not have access to", href: null };
    const name = names.get(id);
    if (name === undefined) return { text: REF_NOUNS[kind] + " that is no longer there", href: null };
    return { text: maskIdText(name), href: REF_READERS[kind].href?.(id) ?? null };
  };
}
