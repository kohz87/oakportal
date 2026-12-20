import { describe, expect, it } from "vitest";
import { detailInputName } from "./detail-input-name";

describe("detailInputName", () => {
  it("top-level name", () => {
    expect(detailInputName("KEY", 2)).toBe("detail:KEY:2");
  });

  it("nested name", () => {
    expect(detailInputName("KEY", 2, 1)).toBe("detail:KEY:2:1");
  });
});
