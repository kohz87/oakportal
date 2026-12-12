import { describe, expect, it } from "vitest";
import { isListNavigation } from "./is-list-navigation";

describe("isListNavigation", () => {
  it("is true for a list link with a different tab", () => {
    expect(isListNavigation("/documents/esigning?tab=done", "")).toBe(true);
  });

  it("is false for the same query", () => {
    expect(isListNavigation("/documents/esigning?tab=done", "?tab=done")).toBe(
      false,
    );
  });

  it("is true for the plain list from a filtered list", () => {
    expect(isListNavigation("/documents/esigning", "?tab=done")).toBe(true);
  });

  it("is false when only the encoding or the order of the parameters differs", () => {
    expect(
      isListNavigation(
        "/documents/esigning?q=a%20b&tab=done",
        "?tab=done&q=a+b",
      ),
    ).toBe(false);
  });

  it("is false for an envelope page or the wizard", () => {
    expect(isListNavigation("/documents/esigning/e1?back=x", "")).toBe(false);
    expect(isListNavigation("/documents/esigning/new", "")).toBe(false);
  });
});
