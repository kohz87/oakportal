import { hasOwn } from "./has-own";
import { SUBJECT_LINE_KEY } from "./resolutions/subject-line-key";
import { subjectLineOf } from "./resolutions/subject-line-of";
import type { TemplateScope } from "./render-types";
import { walkPath } from "./walk-path";

// Resolves a token path against the scope. A first segment that names a repeat alias (for
// example "officer") is looked up in the current item. Otherwise the whole path may be a flat key
// ("company.name"), or the path may walk nested objects from the data. The subject line of
// the resolutions is read from the text typed for them.
export function lookupPath(scope: TemplateScope, path: string): unknown {
  if (path === SUBJECT_LINE_KEY) return subjectLineOf(scope.data);
  const [head = "", ...rest] = path.split(".");
  if (hasOwn(scope.aliases, head)) return walkPath(scope.aliases[head], rest);
  if (hasOwn(scope.data, path)) return scope.data[path];
  if (hasOwn(scope.data, head)) return walkPath(scope.data[head], rest);
  return undefined;
}
