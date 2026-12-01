import type { ScopedTx } from "../../../src/lib/db/scoped-types";

// The raw client (or its transaction client) offers the model methods the shared billing functions use, but is not scoped to
// a workspace: callers pass the workspace id to those functions themselves.
export function asScopedTx(client: unknown): ScopedTx {
  return client as ScopedTx;
}
