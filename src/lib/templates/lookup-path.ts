import { hasOwn } from "./has-own";
import type { TemplateScope } from "./render-types";
import { walkPath } from "./walk-path";

// Resolves a token path against the scope. A first segment that names a repeat alias (for
// example "officer") is looked up in the current item. Otherwise the whole path may be a flat key
// ("company.name"), or the path may walk nested objects from the data.
export function lookupPath(scope: TemplateScope, path: string): unknown {
  const [head = "", ...rest] = path.split(".");
  if (hasOwn(scope.aliases, head)) return walkPath(scope.aliases[head], rest);
  if (hasOwn(scope.data, path)) return scope.data[path];
  if (hasOwn(scope.data, head)) return walkPath(scope.data[head], rest);
  return undefined;
}
