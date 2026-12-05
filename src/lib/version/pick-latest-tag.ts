import { compareVersions } from "./compare-versions";
import { parseReleaseTag } from "./parse-release-tag";

export interface LatestTag {
  tag: string;
  parts: [number, number, number];
}

// The highest vX.Y.Z tag in a list of tag names. Other names (branches-as-tags, pre-releases) are ignored. Null when none match.
export function pickLatestTag(names: readonly string[]): LatestTag | null {
  let best: LatestTag | null = null;
  for (const tag of names) {
    const parts = parseReleaseTag(tag);
    if (parts && (!best || compareVersions(parts, best.parts) > 0)) best = { tag, parts };
  }
  return best;
}
