import { describe, expect, it } from "vitest";
import { childInputName } from "./child-input-name";

describe("childInputName", () => {
  it("name for option index", () => {
    expect(childInputName("KEY", 2)).toBe("child:KEY:2");
  });
});
