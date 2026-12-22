import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { buildEnvForPhase } from "./build-env-for-phase";

const made: string[] = [];
afterAll(() => made.forEach((dir) => rmSync(dir, { recursive: true, force: true })));

function checkout(packageJson: string | null): string {
  const dir = mkdtempSync(join(tmpdir(), "oak-phase-"));
  made.push(dir);
  if (packageJson !== null) writeFileSync(join(dir, "package.json"), packageJson);
  return dir;
}

describe("buildEnvForPhase", () => {
  it("works the facts out for a production build and the dev server", () => {
    for (const phase of ["phase-production-build", "phase-development-server"]) {
      expect(buildEnvForPhase(phase, checkout('{"version":"0.2.0"}')).OAK_BUILD_VERSION).toBe("0.2.0");
    }
  });

  it("does nothing when a built server starts, or for any other phase", () => {
    for (const phase of ["phase-production-server", "phase-export", "phase-test"]) expect(buildEnvForPhase(phase, checkout('{"version":"0.2.0"}'))).toEqual({});
  });

  it("never stops the start: an unreadable or broken package.json gives no facts", () => {
    expect(buildEnvForPhase("phase-production-build", checkout(null))).toEqual({});
    expect(buildEnvForPhase("phase-production-build", checkout("{not json"))).toEqual({});
  });
});
