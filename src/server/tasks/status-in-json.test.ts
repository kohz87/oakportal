import { describe, expect, it } from "vitest";
import { statusInJson } from "./status-in-json";

describe("statusInJson", () => {
  it("reads the status text and nothing else", () => {
    expect(statusInJson({ status: "PAUSED" })).toBe("PAUSED");
    expect(statusInJson({ status: 3 })).toBeNull();
    expect(statusInJson(null)).toBeNull();
    expect(statusInJson("PAUSED")).toBeNull();
    expect(statusInJson(undefined)).toBeNull();
    expect(statusInJson([])).toBeNull();
    expect(statusInJson({})).toBeNull();
    expect(statusInJson({ status: null })).toBeNull();
  });
});
