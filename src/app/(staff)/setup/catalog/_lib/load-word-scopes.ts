import { cache } from "react";
import { requireCtx } from "@/lib/auth/require-ctx";
import { PermissionError } from "@/lib/errors";
import { hasPermission } from "@/lib/permissions/has-permission";
import { listWordScopes, type WordScope } from "@/server/catalog/list-word-scopes";

// The catalogue's scopes of work that are still Word files, by section, and whether the person may convert them. Read once per request; none without access to sections.
export const loadWordScopes = cache(async (): Promise<{ scopes: Map<string, WordScope>; canConvert: boolean }> => {
  const ctx = await requireCtx();
  try {
    const [scopes, canUpdate] = await Promise.all([listWordScopes(ctx), hasPermission(ctx, "partials", "update")]);
    return { scopes: new Map(scopes.map((scope) => [scope.id, scope])), canConvert: canUpdate && ctx.actor !== "agent" };
  } catch (err) {
    if (err instanceof PermissionError) return { scopes: new Map(), canConvert: false };
    throw err;
  }
});
