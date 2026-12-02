import { describe, expect, it } from "vitest";
import { dropDoubledStop } from "./drop-doubled-stop";

describe("dropDoubledStop", () => {
  it("drops the value's full stop when the sentence stop follows", () => {
    expect(dropDoubledStop("Boardroom 4.", ".")).toBe("Boardroom 4");
    expect(dropDoubledStop("Acme Pte. Ltd.", ". Please attend.")).toBe("Acme Pte. Ltd");
  });
  it("leaves the value alone otherwise", () => {
    expect(dropDoubledStop("Boardroom 4.", ", and")).toBe("Boardroom 4.");
    expect(dropDoubledStop("Boardroom 4", ".")).toBe("Boardroom 4");
    expect(dropDoubledStop("Wait...", ".")).toBe("Wait...");
    expect(dropDoubledStop(".", ".")).toBe(".");
    expect(dropDoubledStop("Boardroom 4.", "")).toBe("Boardroom 4.");
  });
});
