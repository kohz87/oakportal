import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { splitSurplusBackups } from "./split-surplus-backups";

const source = fc.record({
  status: fc.constantFrom("COMPLETED", "FAILED"),
  backupType: fc.constantFrom("SCHEDULED", "MANUAL"),
  manifestJson: fc.constantFrom({ missingFiles: [] }, { missingFiles: [{}] }, { missingFiles: [], missingTemplateFiles: [{}] }),
});

describe("splitSurplusBackups", () => {
  it("never removes the newest backup with every file, a manual or failed one, or one of the newest to keep", () => {
    fc.assert(
      fc.property(fc.array(source, { maxLength: 20 }), fc.integer({ min: 1, max: 6 }), (list, keep) => {
        const backups = list.map((backup, i) => ({ id: "b" + i, ...backup }));
        const { surplusIds, keptWholeId } = splitSurplusBackups(backups, keep);
        const isWhole = (b: (typeof backups)[number]) => b.manifestJson.missingFiles.length === 0 && !("missingTemplateFiles" in b.manifestJson);
        const scheduled = backups.filter((b) => b.status === "COMPLETED" && b.backupType === "SCHEDULED");
        const newestWhole = backups.find((b) => b.status === "COMPLETED" && isWhole(b))?.id;
        expect(surplusIds).not.toContain(newestWhole);
        const beyond = scheduled.slice(keep).map((b) => b.id);
        expect([...surplusIds, ...(keptWholeId ? [keptWholeId] : [])].sort()).toEqual([...beyond].sort());
        if (keptWholeId) expect(keptWholeId).toBe(newestWhole);
      }),
    );
  });
});
