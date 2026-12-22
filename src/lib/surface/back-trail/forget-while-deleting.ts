import { forgetVisit } from "./forget-visit";
import { readTrail } from "./read-trail";
import { writeTrail } from "./write-trail";

/**
 * Runs a delete from the deleted record's page (or its list) so that Back never returns to that record. The page is
 * forgotten first, because a delete that works may leave by redirect; a refused delete puts it back.
 */
export async function forgetWhileDeleting<T extends { ok: boolean } | null>(scope: string | null, path: string, run: () => Promise<T>): Promise<T> {
  if (!scope) return run();
  const before = readTrail(scope);
  forgetVisit(scope, path);
  const result = await run();
  if (result && !result.ok) writeTrail(scope, before);
  return result;
}
