import type { DetailChange } from "@/lib/diff/detail-change";

// One changed setting, or nothing when both versions have the same. An empty text counts as not there.
export function changeOf(label: string, before: string | null, after: string | null): DetailChange[] {
  const old = before || null;
  const now = after || null;
  return old === now ? [] : [{ label, before: old, after: now }];
}
