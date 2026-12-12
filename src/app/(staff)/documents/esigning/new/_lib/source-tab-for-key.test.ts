import { describe, expect, it } from "vitest";
import { sourceTabForKey } from "./source-tab-for-key";

const enabled = ["vault", "generated", "upload"] as const;

describe("sourceTabForKey", () => {
  it("moves with the arrow keys, wrapping at both ends", () => {
    expect(sourceTabForKey("ArrowRight", "vault", enabled)).toBe("generated");
    expect(sourceTabForKey("ArrowRight", "upload", enabled)).toBe("vault");
    expect(sourceTabForKey("ArrowLeft", "vault", enabled)).toBe("upload");
  });

  it("jumps to the first and last tab with Home and End", () => {
    expect(sourceTabForKey("Home", "upload", enabled)).toBe("vault");
    expect(sourceTabForKey("End", "vault", enabled)).toBe("upload");
  });

  it("ignores other keys", () => {
    expect(sourceTabForKey("Enter", "vault", enabled)).toBeNull();
    expect(sourceTabForKey("Tab", "vault", enabled)).toBeNull();
  });

  it("starts from the first tab when the current one is not enabled, and gives nothing for an empty list", () => {
    expect(sourceTabForKey("ArrowLeft", "sharepoint", enabled)).toBe("vault");
    expect(sourceTabForKey("ArrowRight", "sharepoint", enabled)).toBe("vault");
    expect(sourceTabForKey("ArrowRight", "vault", [])).toBeNull();
  });
});
