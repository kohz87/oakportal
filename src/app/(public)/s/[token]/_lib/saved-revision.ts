// The server revision noted in this tab's saved answers; 0 when there is none or the text cannot be read.
export function savedRevision(raw: string | null): number {
  if (raw === null) return 0;
  try {
    const parsed = JSON.parse(raw) as { revision?: unknown } | null;
    const revision = Number(parsed?.revision ?? 0);
    return Number.isSafeInteger(revision) && revision > 0 ? revision : 0;
  } catch {
    return 0;
  }
}
