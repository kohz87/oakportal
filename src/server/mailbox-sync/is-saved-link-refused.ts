import { GraphError } from "@/lib/graph/graph-error";

// True when Graph refuses a saved link with a plain 400 or 404 (without a sync-state code), for example after the mailbox's address was
// renamed. Such a link will never work again, so the round starts again from the look-back window once (the link table stops rows doubling).
export function isSavedLinkRefused(err: unknown): boolean {
  return err instanceof GraphError && (err.status === 400 || err.status === 404);
}
