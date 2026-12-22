import { readTrail } from "./read-trail";
import { writeTrail } from "./write-trail";

/** Takes one address out of the trail: a record that was merged away or deleted, so Back never returns to it. */
export function forgetVisit(scope: string, path: string): void {
  writeTrail(scope, readTrail(scope).filter((e) => e.path !== path));
}
