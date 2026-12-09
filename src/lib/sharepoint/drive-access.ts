import type { GraphTiming } from "@/lib/graph/graph-timing";

// What a drive call needs: a Graph token and the library's drive ID. Tests pass a timing with their own sleep.
export interface DriveAccess {
  token: string;
  driveId: string;
  timing?: GraphTiming & { retryStatuses?: readonly number[] };
}
