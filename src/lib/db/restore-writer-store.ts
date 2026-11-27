import { AsyncLocalStorage } from "node:async_hooks";

// The workspace id of the restore that is running in this async call chain, if any. Only the restore's own work (the safety
// backup and the restore itself) runs inside it, so it may write while the workspace is marked as restoring.
export const restoreWriterStore = new AsyncLocalStorage<string>();
