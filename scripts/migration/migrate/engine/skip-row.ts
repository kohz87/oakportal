export type Prepared =
  | { skip: true; reason: string; warn: boolean }
  | { skip: false; data: Record<string, unknown>; notes?: string[] };

export const skipRow = (reason: string, warn = false): Prepared => ({ skip: true, reason, warn });
