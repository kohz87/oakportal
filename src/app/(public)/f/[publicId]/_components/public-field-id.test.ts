import { describe, expect, it } from "vitest";
import { publicFieldId } from "./public-field-id";

describe("publicFieldId", () => {
  it("prefixes the key", () => {
    expect(publicFieldId("full_name")).toBe("pf-full_name");
  });
  it("replaces characters that are not safe in an id", () => {
    expect(publicFieldId("a b.c")).toBe("pf-a-b-c");
  });
});
