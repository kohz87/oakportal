export type Prepared =
  | { skip: true; reason: string; warn: boolean }
  | { skip: false; data: Record<string, unknown>; notes?: string[]; binnedFrom?: Date; lateLinks?: PendingLink[] };

// A parent link to set after the row is written (the row's id is known only then).
export type PendingLink = { field: string; parentModel: string; sourceParentId: string };

export const skipRow = (reason: string, warn = false): Prepared => ({ skip: true, reason, warn });
