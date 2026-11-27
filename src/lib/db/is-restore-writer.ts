import { restoreWriterStore } from "./restore-writer-store";

// True when the current call chain belongs to the restore of this workspace.
export function isRestoreWriter(workspaceId: string): boolean {
  return restoreWriterStore.getStore() === workspaceId;
}
