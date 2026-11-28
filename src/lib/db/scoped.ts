import type { Ctx } from "@/lib/ctx/types";
import { assertWorkspaceWritable } from "./assert-workspace-writable";
import { db } from "./client";
import { isBusinessModel } from "./is-business-model";
import { scopeOperationArgs } from "./scope-operation";
import { CREATE_OPERATIONS, WRITE_OPERATIONS } from "./scope-operation-constants";
import { scopedTxStore } from "./scoped-tx-store";

// Returns a client extension that scopes every query on business models to ctx.workspaceId.
// Reads get workspaceId added to where; creates get it added to data; updates and deletes
// get it added to where, so a row from another workspace is not found. Operations not in
// scope-operation.ts throw, and so does any model outside BUSINESS_MODELS (identity models use the raw db). Raw $queryRaw bypasses this, so do not use it on business models.
// Writes (create, update, delete, upsert) are refused with a ConflictError while a restore runs in the workspace; reads still work.
// Inside getScopedDb(ctx).$transaction the restore check runs on the transaction's own connection (one connection per transaction).
export function getScopedDb(ctx: Ctx) {
  const scopedBase = db.$extends({
    name: "workspaceScope",
    query: {
      $allModels: {
        async $allOperations({ model, operation, args, query }) {
          if (!isBusinessModel(model)) {
            throw new Error("Model " + model + " is not a workspace business model and is not reachable through getScopedDb.");
          }
          const scoped = scopeOperationArgs(model, operation, args, ctx.workspaceId);
          if (operation === "upsert" || WRITE_OPERATIONS.includes(operation) || CREATE_OPERATIONS.includes(operation)) {
            await assertWorkspaceWritable(ctx.workspaceId, scopedTxStore.getStore());
          }
          return query(scoped);
        },
      },
    },
  });
  // Typed as the plain scoped client on purpose: the wrapper only changes how $transaction runs, not what callers may call.
  return scopedBase.$extends({
    name: "workspaceScopeTransaction",
    client: {
      // Interactive transactions remember their client for the write check. The array form carries no callback and passes through.
      $transaction: ((arg: unknown, options?: unknown): unknown => {
        const base = scopedBase.$transaction as (a: unknown, o?: unknown) => unknown;
        if (typeof arg !== "function") return base.call(scopedBase, arg, options);
        const fn = arg as (tx: never) => unknown;
        return base.call(scopedBase, (tx: never) => scopedTxStore.run(tx, () => fn(tx)), options);
      }) as typeof scopedBase.$transaction,
    },
  }) as unknown as typeof scopedBase;
}
