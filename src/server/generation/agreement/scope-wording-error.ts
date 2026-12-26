import { ValidationError } from "@/lib/errors";
import { mayTakeScope } from "@/lib/templates/word-section/may-take-scope";
import type { ScopeWording } from "./load-scope-wordings";

// The refusal of a letter whose scopes of work cannot print: each by its service with why, and where to put it right. Null when all of them can.
// status: of the agreement, which decides whether the wording in Setup may be put on it (mayTakeScope).
export function scopeWordingError(services: readonly { name: string; wording: ScopeWording | undefined }[], status: string): ValidationError | null {
  const wrong = services.flatMap(({ name, wording }) => (wording && "problem" in wording ? [{ name, ...wording }] : []));
  if (wrong.length === 0) return null;
  const said = wrong.map(({ name, problem }) => "The scope of work for " + name + " can't be printed. " + problem);
  const next = wrong.every(({ offer, isLost }) => offer && mayTakeScope(status, isLost))
    ? "Setup has a later wording: open the agreement in Money › Agreements to see it and use it."
    : "Open the agreement in Money › Agreements to see what to do.";
  return new ValidationError([...new Set([...said, next])].join(" "));
}
