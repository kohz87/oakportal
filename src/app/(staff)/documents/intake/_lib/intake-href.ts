import type { IntakeKind } from "@/server/intake/intake-kind";

// The inbox address for one source (null is All). The selected item is not kept when the source changes.
export function intakeHref(kind: IntakeKind | null, itemId?: string): string {
  const params = new URLSearchParams();
  if (kind) params.set("source", kind);
  if (itemId) params.set("item", itemId);
  const query = params.toString();
  return query ? "/documents/intake?" + query : "/documents/intake";
}
