import { describe, expect, it, vi } from "vitest";
import type { MigrationContext } from "../../scripts/migration/migrate/context/types";
import { restoreDroppedFind } from "../../scripts/migration/repair/lib/restore-dropped-find";
import { restoreDroppedFormat } from "../../scripts/migration/repair/lib/restore-dropped-format";
import { RESTORE_PLANS } from "../../scripts/migration/repair/lib/restore-dropped-plans";

vi.mock("../../scripts/migration/migrate/engine/cached-columns", () => ({ cachedColumns: async () => new Map() }));
vi.mock("../../scripts/migration/migrate/engine/read-source-rows", () => ({
  readSourceRows: async () => [{ id: "zz-row", formId: "zz-parent", contactId: "zz-parent", key: "zz_key", optionPresetId: "zz-list" }],
}));
vi.mock("../../scripts/migration/migrate/engine/delegate-for", () => ({
  delegateFor: (_ctx: unknown, model: string) => ({ findFirst: async () => (model === "Form" || model === "Contact" ? { id: "zz-parent", deletedAt: null } : null) }),
}));
vi.mock("../../scripts/migration/migrate/engine/prepare-row", () => ({
  prepareRow: async () => ({ skip: true, reason: "a field could not be converted (ZZ UX TEST secret value)", warn: true }),
}));

describe("a row that cannot be converted", () => {
  // A conversion message can quote the value it failed on, which may be a note's text.
  it("is reported without the message's quoted value, for questions and notes", async () => {
    for (const plan of RESTORE_PLANS) {
      const { report } = await restoreDroppedFind({} as MigrationContext, plan);
      expect(report.cannot).toEqual({ "a field could not be converted": 1 });
      const text = restoreDroppedFormat({ workspaceSlug: "zz", workspaceId: "w", dryRun: true, tables: [report], audit: "dry-run" }).join("\n");
      expect(text).toContain("could not be converted");
      expect(text).not.toContain("secret");
    }
  });
});
