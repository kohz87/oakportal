import { describe, expect, it } from "vitest";
import { parseArgs } from "../../scripts/migration/migrate/cli/parse-args";

describe("parseArgs", () => {
  it("reads the workspace slug, dry run and one module", () => {
    expect(parseArgs(["--workspace-slug", "migration-test", "--dry-run", "--only", "crm"])).toEqual({
      workspaceSlug: "migration-test",
      dryRun: true,
      only: "crm",
    });
  });

  it("accepts the equals form", () => {
    expect(parseArgs(["--workspace-slug=oaktree"])).toEqual({ workspaceSlug: "oaktree", dryRun: false, only: null });
  });

  it("refuses a missing slug, a bad slug, an unknown module and unknown flags", () => {
    expect(() => parseArgs([])).toThrow(/required/);
    expect(() => parseArgs(["--workspace-slug", "Bad Slug"])).toThrow(/lower case/);
    expect(() => parseArgs(["--workspace-slug", "a1", "--only", "nope"])).toThrow(/--only/);
    expect(() => parseArgs(["--workspace-slug", "a1", "--force"])).toThrow(/Unknown/);
  });
});
