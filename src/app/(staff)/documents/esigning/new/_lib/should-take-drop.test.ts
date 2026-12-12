import { describe, expect, it } from "vitest";
import { shouldTakeDrop } from "./should-take-drop";

describe("shouldTakeDrop", () => {
  it("takes a drag that carries files", () => {
    expect(shouldTakeDrop({ types: ["Files"], defaultPrevented: false })).toBe(true);
  });

  it("does not take text, or a document dragged inside the page", () => {
    expect(shouldTakeDrop({ types: ["text/plain"], defaultPrevented: false })).toBe(false);
    expect(shouldTakeDrop({ types: ["text/x-oak-doc"], defaultPrevented: false })).toBe(false);
  });

  it("does not take a drop another part of the page already handled", () => {
    expect(shouldTakeDrop({ types: ["Files"], defaultPrevented: true })).toBe(false);
  });
});
