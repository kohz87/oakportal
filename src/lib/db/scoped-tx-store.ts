import { AsyncLocalStorage } from "node:async_hooks";
import type { RestoreMarkerReader } from "./assert-workspace-writable";

// The transaction client of the scoped $transaction that this async call chain runs in, if any. The scoped client's
// write check reads the restore marker through it, so a write inside a transaction does not take a second pool connection.
export const scopedTxStore = new AsyncLocalStorage<RestoreMarkerReader>();
