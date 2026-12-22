import { describe, expect, it } from "vitest";
import type { EnvelopeView } from "./envelope-types";
import { copyRows } from "./copy-rows";

const signer = { id: "r1", name: "ZZ Signer One", type: "SIGNER", email: "zz.signer@example.test" };
const cc = { id: "c1", name: "ZZ Copy Person", type: "CC", email: "zz.copy@example.test" };
const envelopeWith = (recipients: object[]) => ({ id: "e1", recipients }) as unknown as EnvelopeView;

describe("copyRows", () => {
  it("returns only the CC people, in envelope order, with name and email", () => {
    const second = { id: "c2", name: "ZZ Copy Two", type: "CC", email: "zz.two@example.test" };
    expect(copyRows(envelopeWith([signer, cc, second]))).toEqual([
      { id: "c1", name: "ZZ Copy Person", email: "zz.copy@example.test" },
      { id: "c2", name: "ZZ Copy Two", email: "zz.two@example.test" },
    ]);
  });

  it("never includes a signer, even one with no email", () => {
    const noEmail = { id: "r2", name: "ZZ Signer Two", type: "SIGNER", email: null };
    expect(copyRows(envelopeWith([signer, noEmail]))).toEqual([]);
  });

  it("says No email address for a CC person without one", () => {
    expect(copyRows(envelopeWith([{ ...cc, email: null }]))).toEqual([{ id: "c1", name: "ZZ Copy Person", email: "No email address" }]);
  });

  it("returns an empty list when nobody is copied", () => {
    expect(copyRows(envelopeWith([signer]))).toEqual([]);
    expect(copyRows(envelopeWith([]))).toEqual([]);
  });
});
