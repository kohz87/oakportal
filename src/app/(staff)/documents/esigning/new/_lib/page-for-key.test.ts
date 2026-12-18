import { describe, expect, it } from "vitest";
import { pageForKey } from "./page-for-key";

// A list keeps its page while its key is the same, and starts again at page 1 when the key changes.
describe("pageForKey", () => {
  it("keeps the page when the key is the same", () => {
    expect(pageForKey({ key: "VAULT|c1|", page: 3 }, "VAULT|c1|")).toBe(3);
  });

  it("gives page 1 when the key is new", () => {
    expect(pageForKey({ key: "VAULT|c1|", page: 3 }, "GENERATED|c1|")).toBe(1);
  });
});
