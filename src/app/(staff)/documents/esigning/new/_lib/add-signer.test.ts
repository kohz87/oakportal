import { describe, expect, it } from "vitest";
import { addSigner } from "./add-signer";

const input = { name: "Mei Ling Tan", role: "Director", email: "mei@example.com", address: "", contactId: "c1", officerId: null };

describe("addSigner", () => {
  it("adds a signer for every document with a temporary id", () => {
    const list = addSigner([], ["d1", "d2"], input);
    expect(list).toHaveLength(1);
    expect(list[0].id.startsWith("new-")).toBe(true);
    expect(list[0].documentIds).toEqual(["d1", "d2"]);
  });

  it("does not add the same person twice", () => {
    const once = addSigner([], ["d1"], input);
    expect(addSigner(once, ["d1"], input)).toHaveLength(1);
  });
});
