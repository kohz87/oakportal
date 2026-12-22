import { mkdtempSync, rmSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { getBuildInfo } from "./get-build-info";
import { makeBuildEnv } from "./make-build-env";
import { readGitCommit } from "./read-git-commit";

const HASH = "0123456789abcdef0123456789abcdef01234567";

const made: string[] = [];
afterAll(() => made.forEach((dir) => rmSync(dir, { recursive: true, force: true })));

function checkout(withGit: boolean): string {
  const dir = mkdtempSync(join(tmpdir(), "oak-build-"));
  made.push(dir);
  writeFileSync(join(dir, "package.json"), JSON.stringify({ version: "0.2.0" }));
  if (withGit) mkdirSync(join(dir, ".git"));
  return dir;
}

describe("build info", () => {
  it("records the commit git reports, full and short", () => {
    expect(readGitCommit(checkout(true), () => HASH + "\n")).toEqual({ full: HASH, short: "0123456" });
  });

  it("is null without a .git folder, without git, or with a strange answer", () => {
    expect(readGitCommit(checkout(false), () => HASH)).toBeNull();
    expect(readGitCommit(checkout(true), () => { throw new Error("git: not found"); })).toBeNull();
    expect(readGitCommit(checkout(true), () => "not a hash")).toBeNull();
  });

  it("makes the env next.config hands to the build, with empty commit when git is missing", () => {
    const now = new Date("2026-12-05T06:05:00Z");
    expect(makeBuildEnv(checkout(true), now, () => HASH)).toEqual({ OAK_BUILD_VERSION: "0.2.0", OAK_BUILD_COMMIT: HASH, OAK_BUILD_TIME: "2026-12-05T06:05:00.000Z" });
    expect(makeBuildEnv(checkout(false), now).OAK_BUILD_COMMIT).toBe("");
  });

  it("reads what was built, and falls back when the build facts are missing", () => {
    expect(getBuildInfo({ OAK_BUILD_VERSION: "0.2.0", OAK_BUILD_COMMIT: HASH, OAK_BUILD_TIME: "2026-12-05T06:05:00.000Z" })).toEqual({ version: "0.2.0", commit: HASH, commitShort: "0123456", builtAt: "2026-12-05T06:05:00.000Z" });
    expect(getBuildInfo({ OAK_BUILD_VERSION: "0.2.0", OAK_BUILD_COMMIT: "", OAK_BUILD_TIME: "garbage" })).toEqual({ version: "0.2.0", commit: null, commitShort: null, builtAt: null });
    expect(getBuildInfo({})).toEqual({ version: "unknown", commit: null, commitShort: null, builtAt: null });
  });
});
