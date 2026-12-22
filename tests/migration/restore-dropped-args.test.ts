import { describe, expect, it } from "vitest";
import { parseRestoreDroppedArgs } from "../../scripts/migration/repair/restore-dropped-args";

describe("restore-dropped-rows arguments", () => {
  it("previews with --dry-run and writes only with --yes", () => {
    expect(parseRestoreDroppedArgs(["--backup", "a.oakbackup", "--workspace", "kopi-lane", "--dry-run"])).toEqual({ backup: "a.oakbackup", workspaceSlug: "kopi-lane", dryRun: true });
    expect(parseRestoreDroppedArgs(["--backup=a.oakbackup", "--workspace=kopi-lane", "--yes"]).dryRun).toBe(false);
  });
  it("is a preview when it says neither, and refuses both", () => {
    expect(parseRestoreDroppedArgs(["--backup", "a", "--workspace", "kopi-lane"]).dryRun).toBe(true);
    expect(() => parseRestoreDroppedArgs(["--backup", "a", "--workspace", "kopi-lane", "--yes", "--dry-run"])).toThrow(/not both/);
    expect(() => parseRestoreDroppedArgs(["--workspace", "kopi-lane", "--yes"])).toThrow(/--backup/);
  });
});
