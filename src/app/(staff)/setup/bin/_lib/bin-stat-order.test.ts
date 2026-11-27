import { describe, expect, it } from "vitest";
import { BIN_STAT_KINDS_COMPLETE, BIN_STAT_LABEL, BIN_STAT_ORDER } from "./bin-stat-order";

describe("bin stat tiles", () => {
  it("has a tile and a plural label for every deleted kind", () => {
    expect(BIN_STAT_KINDS_COMPLETE).toBe(true);
    expect(BIN_STAT_ORDER.map((kind) => BIN_STAT_LABEL[kind]).slice(0, 4)).toEqual(["Companies", "Contacts", "Generated documents", "Vault documents"]);
  });
});
