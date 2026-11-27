import { cache } from "react";
import { requireCtx } from "@/lib/auth/require-ctx";
import { PermissionError } from "@/lib/errors";
import { listScopePartials, type ScopePartial } from "@/server/catalog/list-scope-partials";

// The scope-of-work partials for the catalog page, read once per request however many variant rows ask. Null without
// access to partials, which leaves the scope field out of the Edit dialog.
export const loadScopePartials = cache(async (): Promise<ScopePartial[] | null> => {
  const ctx = await requireCtx();
  try {
    return await listScopePartials(ctx);
  } catch (err) {
    if (err instanceof PermissionError) return null;
    throw err;
  }
});
