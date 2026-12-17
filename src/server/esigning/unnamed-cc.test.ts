import { describe, expect, it } from "vitest";
import { isUnnamedCc } from "./unnamed-cc";

describe("isUnnamedCc", () => {
  it("is true for a CC whose name is the part of the email before the @", () => {
    expect(isUnnamedCc({ type: "CC", name: "jane_doe", email: "jane_doe@example.test" })).toBe(true);
    expect(isUnnamedCc({ type: "CC", name: "Jane_Doe", email: "jane_doe@example.test" })).toBe(true);
    expect(isUnnamedCc({ type: "CC", name: "", email: "jane_doe@example.test" })).toBe(true);
  });
  it("is false for a CC with a real name, a signer, or no email", () => {
    expect(isUnnamedCc({ type: "CC", name: "ZZ UX TEST Jane", email: "jane_doe@example.test" })).toBe(false);
    expect(isUnnamedCc({ type: "SIGNER", name: "jane_doe", email: "jane_doe@example.test" })).toBe(false);
    expect(isUnnamedCc({ type: "CC", name: "jane_doe", email: null })).toBe(false);
  });
});
