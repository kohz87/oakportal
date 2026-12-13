import { describe, expect, it } from "vitest";
import { signersAhead, type TurnSigner } from "./signers-ahead";

function signer(id: string, extra: Partial<TurnSigner> = {}): TurnSigner {
  return { id, type: "SIGNER", status: "NOTIFIED", signingOrder: null, signingGroup: null, ...extra };
}

describe("signersAhead", () => {
  it("names nobody in a parallel envelope", () => {
    const all = [signer("a"), signer("b"), signer("c")];
    expect(signersAhead(all[1]!, all, "PARALLEL")).toEqual([]);
  });

  it("sequential: step 3 sees steps 1 and 2 but not a signed step 1", () => {
    const one = signer("one", { signingOrder: 1 });
    const two = signer("two", { signingOrder: 2 });
    const three = signer("three", { signingOrder: 3 });
    expect(signersAhead(three, [one, two, three], "SEQUENTIAL").map((s) => s.id)).toEqual(["one", "two"]);
    const signedOne = { ...one, status: "SIGNED" };
    expect(signersAhead(three, [signedOne, two, three], "SEQUENTIAL").map((s) => s.id)).toEqual(["two"]);
  });

  it("mixed: group B sees group A and the null group, not C", () => {
    const a = signer("a", { signingGroup: "A" });
    const nullGroup = signer("nullGroup", { signingGroup: null });
    const b = signer("b", { signingGroup: "B" });
    const c = signer("c", { signingGroup: "C" });
    expect(signersAhead(b, [a, nullGroup, b, c], "MIXED").map((s) => s.id)).toEqual(["a", "nullGroup"]);
  });

  it("never lists CC people, declined signers or the recipient", () => {
    const cc = signer("cc", { type: "CC", signingOrder: 1 });
    const declined = signer("declined", { signingOrder: 1, status: "DECLINED" });
    const me = signer("me", { signingOrder: 2 });
    expect(signersAhead(me, [cc, declined, me], "SEQUENTIAL")).toEqual([]);
  });
});
