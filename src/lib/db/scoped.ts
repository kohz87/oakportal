import type { Ctx } from "@/lib/ctx/types";
import { db } from "./client";
import { isBusinessModel } from "./is-business-model";
import { scopeOperationArgs } from "./scope-operation";

// Returns a client extension that scopes every query on business models to ctx.workspaceId.
// Reads get workspaceId added to where; creates get it added to data; updates and deletes
// get it added to where, so a row from another workspace is not found. Operations not in
// scope-operation.ts throw. Raw $queryRaw bypasses this, so do not use it on business models.
export function getScopedDb(ctx: Ctx) {
  return db.$extends({
    name: "workspaceScope",
    query: {
      $allModels: {
        $allOperations({ model, operation, args, query }) {
          if (!isBusinessModel(model)) return query(args);
          return query(scopeOperationArgs(operation, args, ctx.workspaceId));
        },
      },
    },
  });
}
