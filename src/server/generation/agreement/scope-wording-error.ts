import { ValidationError } from "@/lib/errors";
import type { ScopeWording } from "./load-scope-wordings";

// The refusal of a letter whose scopes of work cannot print: each by its service with why, and where to put it right. Null when all of them can.
// canTake: the agreement is still a draft, so the wording in Setup may be put on it.
export function scopeWordingError(services: readonly { name: string; wording: ScopeWording | undefined }[], canTake: boolean): ValidationError | null {
  const wrong = services.flatMap(({ name, wording }) => (wording && "problem" in wording ? [{ name, ...wording }] : []));
  if (wrong.length === 0) return null;
  const said = wrong.map(({ name, problem }) => "The scope of work for " + name + " can't be printed. " + problem);
  const next = canTake && wrong.every(({ offer }) => offer)
    ? "Setup has a later wording: open the agreement in Money › Agreements to see it and use it."
    : "Open the agreement in Money › Agreements to see what to do.";
  return new ValidationError([...new Set([...said, next])].join(" "));
}
