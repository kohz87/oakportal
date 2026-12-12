import { describe, expect, it } from "vitest";
import { signingLinkRowState } from "./signing-link-row-state";

type Sig = Parameters<typeof signingLinkRowState>[0];
const sig = (id: string, name: string, over: Partial<Sig> = {}): Sig => ({
  id, name, type: "SIGNER", status: "QUEUED", signingOrder: null, signingGroup: null, linkAvailable: false, ...over,
});

describe("the Signing links row for one signer", () => {
  it("offers a copy for a waiting signer with a stored link", () => {
    const a = sig("a", "Mei Ling Tan", { status: "NOTIFIED", signingOrder: 1, linkAvailable: true });
    expect(signingLinkRowState(a, [a], "SEQUENTIAL")).toEqual({ kind: "copy" });
  });

  it("gives a recoverable unavailable state for a waiting signer with no stored link", () => {
    const a = sig("a", "Mei Ling Tan", { status: "NOTIFIED", signingOrder: 1, linkAvailable: false });
    expect(signingLinkRowState(a, [a], "PARALLEL")).toEqual({ kind: "unavailable", recovery: "new-link" });
  });

  it("says a signed or declined signer has finished", () => {
    const signed = sig("a", "A", { status: "SIGNED", linkAvailable: true });
    const declined = sig("b", "B", { status: "DECLINED" });
    expect(signingLinkRowState(signed, [signed, declined], "PARALLEL")).toEqual({ kind: "signed" });
    expect(signingLinkRowState(declined, [signed, declined], "PARALLEL")).toEqual({ kind: "declined" });
  });

  it("names the signers before a queued signer in sequence", () => {
    const a = sig("a", "Ahmad Faiz", { status: "NOTIFIED", signingOrder: 1 });
    const b = sig("b", "Siti Rahman", { status: "QUEUED", signingOrder: 2 });
    expect(signingLinkRowState(b, [a, b], "SEQUENTIAL")).toEqual({ kind: "waiting", text: "Waiting for Ahmad Faiz" });
    const c = sig("c", "Wei Jie", { status: "QUEUED", signingOrder: 3 });
    const bNotified = sig("b", "Siti Rahman", { status: "NOTIFIED", signingOrder: 2 });
    expect(signingLinkRowState(c, [a, bNotified, c], "SEQUENTIAL")).toEqual({ kind: "waiting", text: "Waiting for Ahmad Faiz and Siti Rahman" });
  });

  it("names only the signers still ahead once one has signed", () => {
    const a = sig("a", "Ahmad Faiz", { status: "SIGNED", signingOrder: 1 });
    const b = sig("b", "Siti Rahman", { status: "NOTIFIED", signingOrder: 2 });
    const c = sig("c", "Wei Jie", { status: "QUEUED", signingOrder: 3 });
    expect(signingLinkRowState(c, [a, b, c], "SEQUENTIAL")).toEqual({ kind: "waiting", text: "Waiting for Siti Rahman" });
  });

  it("joins three or more names with commas and 'and'", () => {
    const a = sig("a", "A", { status: "NOTIFIED", signingOrder: 1 });
    const b = sig("b", "B", { status: "NOTIFIED", signingOrder: 1 });
    const c = sig("c", "C", { status: "NOTIFIED", signingOrder: 1 });
    const d = sig("d", "D", { status: "QUEUED", signingOrder: 2 });
    expect(signingLinkRowState(d, [a, b, c, d], "SEQUENTIAL")).toEqual({ kind: "waiting", text: "Waiting for A, B and C" });
  });

  it("uses the group order for a mixed envelope, and a group that is not earlier is not named", () => {
    const a = sig("a", "Ahmad Faiz", { status: "NOTIFIED", signingGroup: "A" });
    const b = sig("b", "Siti Rahman", { status: "QUEUED", signingGroup: "B" });
    const aQueued = sig("c", "Wei Jie", { status: "QUEUED", signingGroup: "A" });
    expect(signingLinkRowState(b, [a, b], "MIXED")).toEqual({ kind: "waiting", text: "Waiting for Ahmad Faiz" });
    expect(signingLinkRowState(aQueued, [a, aQueued], "MIXED")).toEqual({ kind: "unavailable", recovery: "after-next-signature" });
  });

  it("does not advise voiding while another signer can still sign, which opens the queued link", () => {
    const a = sig("a", "A", { status: "NOTIFIED" });
    const b = sig("b", "B", { status: "QUEUED" });
    expect(signingLinkRowState(b, [a, b], "PARALLEL")).toEqual({ kind: "unavailable", recovery: "after-next-signature" });
  });

  it("advises voiding when nobody else can sign", () => {
    const a = sig("a", "A", { status: "SIGNED" });
    const b = sig("b", "B", { status: "QUEUED" });
    const c = sig("c", "C", { status: "QUEUED" });
    expect(signingLinkRowState(b, [a, b, c], "PARALLEL")).toEqual({ kind: "unavailable", recovery: "void" });
  });

  it("never names a copy recipient as a blocker", () => {
    const cc = sig("cc", "Copy only", { type: "CC", status: "NOTIFIED", signingOrder: 1 });
    const b = sig("b", "B", { status: "QUEUED", signingOrder: 2 });
    expect(signingLinkRowState(b, [cc, b], "SEQUENTIAL")).toEqual({ kind: "unavailable", recovery: "void" });
  });

  it("gives every signer state a row, so nobody drops out", () => {
    const kinds = { QUEUED: "unavailable", NOTIFIED: "copy", VIEWED: "copy", SIGNED: "signed", DECLINED: "declined" } as const;
    for (const [status, kind] of Object.entries(kinds)) {
      const a = sig("a", "A", { status: status as keyof typeof kinds, signingOrder: 1, linkAvailable: true });
      expect(signingLinkRowState(a, [a], "SEQUENTIAL").kind, status).toBe(kind);
    }
  });
});
