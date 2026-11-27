import { restoreWriterStore } from "./restore-writer-store";

// Runs the restore's own work. Writes made inside fn (and what it awaits) to this workspace are not refused by the restoring marker.
export function runAsRestoreWriter<T>(workspaceId: string, fn: () => Promise<T>): Promise<T> {
  return restoreWriterStore.run(workspaceId, fn);
}
