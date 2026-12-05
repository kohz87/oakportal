import { describe, expect, it } from "vitest";
import { compareVersions } from "./compare-versions";
import { parseReleaseTag } from "./parse-release-tag";
import { pickLatestTag } from "./pick-latest-tag";

describe("release tags", () => {
  it("reads vX.Y.Z and nothing else", () => {
    expect(parseReleaseTag("v1.10.0")).toEqual([1, 10, 0]);
    for (const bad of ["1.2.3", "v1.2", "v1.2.3-rc.1", "v1.2.3.4", "release-1", "v1.2.x", "", "v9999999999.0.0"]) expect(parseReleaseTag(bad)).toBeNull();
  });

  it("compares numbers, not text", () => {
    expect(compareVersions([1, 10, 0], [1, 9, 0])).toBeGreaterThan(0);
    expect(compareVersions([0, 2, 0], [0, 10, 0])).toBeLessThan(0);
    expect(compareVersions([2, 0, 0], [1, 99, 99])).toBeGreaterThan(0);
    expect(compareVersions([1, 2, 3], [1, 2, 3])).toBe(0);
  });

  it("picks the highest release tag and ignores the rest", () => {
    expect(pickLatestTag(["v1.9.0", "v1.10.0", "v1.11.0-rc.1", "nightly", "v0.2.0"])?.tag).toBe("v1.10.0");
    expect(pickLatestTag(["v2.0.0-beta", "latest"])).toBeNull();
    expect(pickLatestTag([])).toBeNull();
  });
});
