import { describe, expect, it } from "vitest";
import { readClientName } from "./read-client-name";

const page = (name: string | null) => ({ querySelector: (selector: string) => (selector === "[data-client-name]" && name !== null ? { getAttribute: (attr: string) => (attr === "data-client-name" ? name : null) } : null) });

describe("readClientName", () => {
  it("reads the name a company page, its edit page or its audit page marks", () => {
    expect(readClientName(page("Kopi Lane Holdings Pte. Ltd."))).toBe("Kopi Lane Holdings Pte. Ltd.");
    expect(readClientName(page("  Padded  "))).toBe("Padded");
  });
  it("gives no name on a page that marks none (a list or a not-found page)", () => {
    expect(readClientName(page(null))).toBe("");
  });
});
