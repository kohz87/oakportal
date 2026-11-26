import { describe, expect, it } from "vitest";
import { statusBeforeArchive } from "./status-before-archive";

const d = (s: string) => new Date(s);
const none = { archivedFrom: undefined, finalizedAt: null, unfinalizedAt: null, signedAt: null };

describe("statusBeforeArchive", () => {
  it("trusts the note", () => {
    expect(statusBeforeArchive({ ...none, archivedFrom: "FINALIZED" })).toBe("FINALIZED");
    expect(statusBeforeArchive({ ...none, archivedFrom: "DRAFT", finalizedAt: d("2026-01-02") })).toBe("DRAFT");
  });
  it("works a migrated finalised row out from the dates", () => {
    expect(statusBeforeArchive({ ...none, finalizedAt: d("2026-01-02") })).toBe("FINALIZED");
    expect(statusBeforeArchive({ ...none, finalizedAt: d("2026-01-02"), unfinalizedAt: d("2026-01-01") })).toBe("FINALIZED");
    expect(statusBeforeArchive({ ...none, signedAt: d("2026-01-02") })).toBe("FINALIZED");
  });
  it("gives a draft for a never-finalised or unlocked row", () => {
    expect(statusBeforeArchive(none)).toBe("DRAFT");
    expect(statusBeforeArchive({ ...none, finalizedAt: d("2026-01-01"), unfinalizedAt: d("2026-01-02") })).toBe("DRAFT");
  });
  it("cannot tell when signed and then unlocked", () => {
    expect(statusBeforeArchive({ ...none, signedAt: d("2026-01-01"), unfinalizedAt: d("2026-01-02") })).toBeNull();
  });
});
