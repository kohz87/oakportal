import { describe, expect, it } from "vitest";
import { parsePurgeWorkspaceArgs } from "../../scripts/migration/repair/purge-workspace-args";

describe("the purge tool's arguments", () => {
  it("needs a workspace slug", () => {
    expect(() => parsePurgeWorkspaceArgs(["--dry-run"])).toThrow(/--workspace/);
    expect(() => parsePurgeWorkspaceArgs(["--workspace", "Not A Slug", "--dry-run"])).toThrow();
  });

  it("needs --yes for a real run and refuses both flags together", () => {
    expect(() => parsePurgeWorkspaceArgs(["--workspace", "kopi-lane"])).toThrow(/--dry-run first/);
    expect(() => parsePurgeWorkspaceArgs(["--workspace", "kopi-lane", "--dry-run", "--yes"])).toThrow(/not both/);
    expect(parsePurgeWorkspaceArgs(["--workspace=kopi-lane", "--yes"])).toEqual({
      workspaceSlug: "kopi-lane",
      dryRun: false,
      yes: true,
      forceNotImported: false,
      auditWorkspaceSlug: null,
      confirmWorkspaceId: null,
    });
  });

  it("reads the audit workspace and the tests-only flag, and refuses anything else", () => {
    const options = parsePurgeWorkspaceArgs(["--workspace", "harbourline", "--dry-run", "--audit-workspace", "kopi-lane", "--force-not-imported"]);
    expect(options).toMatchObject({ dryRun: true, auditWorkspaceSlug: "kopi-lane", forceNotImported: true });
    expect(() => parsePurgeWorkspaceArgs(["--workspace", "kopi-lane", "--yes", "--password", "x"])).toThrow(/Unknown argument/);
  });
});
