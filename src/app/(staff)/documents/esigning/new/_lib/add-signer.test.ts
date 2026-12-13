import { describe, expect, it } from "vitest";
import { addSigner } from "./add-signer";

const input = { name: "Mei Ling Tan", role: "Director", email: "mei@example.com", address: "", contactId: "c1", officerId: null };

describe("addSigner", () => {
  it("adds a signer with a temporary id", () => {
    const list = addSigner([], input);
    expect(list).toHaveLength(1);
    expect(list[0].id.startsWith("new-")).toBe(true);
  });

  it("does not add the same person twice", () => {
    expect(addSigner(addSigner([], input), input)).toHaveLength(1);
  });
});
