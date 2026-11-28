// Identity admin — raw client sanctioned by CONTRACTS section 2 and eslint.config.mjs
import { ValidationError } from "@/lib/errors";
import { allGrantKeys } from "./all-grant-keys";

// Checks every posted grant against resources x actions. Duplicates collapse; anything unknown is refused.
export function parseGrantKeys(input: readonly string[]): Set<string> {
  const known = new Set(allGrantKeys());
  const out = new Set<string>();
  for (const key of input) {
    if (!known.has(key)) throw new ValidationError("That permission does not exist.", { grants: ["Unknown permission."] });
    out.add(key);
  }
  return out;
}
