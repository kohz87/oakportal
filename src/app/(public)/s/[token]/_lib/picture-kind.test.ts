import { describe, expect, it } from "vitest";
import { pictureKind } from "./picture-kind";

describe("pictureKind", () => {
  it("names the signature and initials kinds", () => {
    expect(pictureKind("SIGNATURE")).toBe("signature");
    expect(pictureKind("INITIALS")).toBe("initials");
  });

  it("gives null for every other field type", () => {
    expect(pictureKind("TEXT")).toBeNull();
    expect(pictureKind("CHECKBOX")).toBeNull();
    expect(pictureKind("DATE_SIGNED")).toBeNull();
  });
});
