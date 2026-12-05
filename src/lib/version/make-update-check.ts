import type { BuildInfo } from "./build-info";
import { compareVersions } from "./compare-versions";
import { failureMessage } from "./failure-message";
import { pickLatestTag } from "./pick-latest-tag";
import type { FailureKind, UpdateCheck } from "./update-check-types";

export interface MakeUpdateCheckInput {
  build: BuildInfo;
  /** The running version as numbers (the caller has already refused versions that are not plain X.Y.Z). */
  running: readonly number[];
  repo: string;
  now: Date;
  /** The tag names GitHub listed, or null when the request failed. */
  tags: string[] | null;
  /** Why the request failed, when tags is null. */
  failure?: FailureKind;
  /** The latest release from the last good check, kept when this one failed. */
  previousLatest: UpdateCheck["latest"];
}

// Turns what GitHub said (or that it said nothing) into the answer the page shows. Never throws.
export function makeUpdateCheck({ build, running, repo, now, tags, failure = "other", previousLatest }: MakeUpdateCheckInput): UpdateCheck {
  const base = {
    checkedAt: now.toISOString(),
    current: { version: build.version, commit: build.commitShort, builtAt: build.builtAt },
  };
  if (tags === null) return { ...base, status: "unavailable", message: failureMessage(failure, repo), latest: previousLatest };
  const best = pickLatestTag(tags);
  if (!best) return { ...base, status: "no_releases", message: "No releases on GitHub yet", latest: null };
  const version = best.tag.slice(1);
  const latest = { version, tag: best.tag, url: "https://github.com/" + repo + "/releases/tag/" + best.tag };
  const order = compareVersions(best.parts, running);
  if (order > 0) return { ...base, status: "update_available", message: "Version " + version + " is available", latest };
  if (order < 0) return { ...base, status: "ahead", message: "This build is newer than the last release (" + version + ")", latest };
  return { ...base, status: "up_to_date", message: "Up to date", latest };
}
