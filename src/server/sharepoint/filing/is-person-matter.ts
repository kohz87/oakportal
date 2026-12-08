import { GraphError } from "@/lib/graph/graph-error";

// A refusal that waiting rarely fixes (access, a missing site or folder): after the last try the filing goes to a person instead of being given up.
// 408, 423 and 429 are about time, so they are not.
export function isPersonMatter(err: unknown): boolean {
  return err instanceof GraphError && err.status >= 400 && err.status < 500 && ![408, 423, 429].includes(err.status);
}
