import { describe, expect, it } from "vitest";
import { signingSummary } from "./signing-summary";

type Signer = Parameters<typeof signingSummary>[2][number];
const signer = (
  name: string,
  status: string,
  step: number | null = null,
): Signer => ({ name, status, step });

describe("signingSummary", () => {
  it("says no signers yet when there are none", () => {
    expect(signingSummary("PARALLEL", "SENT", [])).toMatchObject({
      total: 0,
      signed: 0,
      heading: "No signers yet",
      groups: [],
    });
  });

  it("counts a parallel envelope as one group with the waiting signers", () => {
    const summary = signingSummary("PARALLEL", "IN_PROGRESS", [
      signer("Ken Lim", "SIGNED"),
      signer("Mei Ling Tan", "NOTIFIED"),
    ]);
    expect(summary).toEqual({
      total: 2,
      signed: 1,
      heading: "Still to sign",
      groups: [{ label: null, names: ["Mei Ling Tan"] }],
    });
  });

  it("labels the steps of a sequential envelope, the current one first and marked as now, and marks who has opened it", () => {
    const summary = signingSummary("SEQUENTIAL", "IN_PROGRESS", [
      signer("A", "SIGNED", 1),
      signer("B", "VIEWED", 2),
      signer("C", "QUEUED", 3),
    ]);
    expect(summary.groups).toEqual([
      { label: "Step 2 (now)", names: ["B (opened)"] },
      { label: "Step 3", names: ["C"] },
    ]);
  });

  it("labels the groups of a mixed envelope and marks the first as now", () => {
    const summary = signingSummary("MIXED", "SENT", [
      signer("A1", "NOTIFIED", 1),
      signer("A2", "QUEUED", 1),
      signer("B1", "QUEUED", 2),
    ]);
    expect(summary.groups).toEqual([
      { label: "Group 1 (now)", names: ["A1", "A2"] },
      { label: "Group 2", names: ["B1"] },
    ]);
  });

  it("does not mark a draft as now", () => {
    const summary = signingSummary("SEQUENTIAL", "DRAFT", [
      signer("A", "QUEUED", 1),
    ]);
    expect(summary.groups).toEqual([{ label: "Step 1", names: ["A"] }]);
  });

  it("says did not sign for a voided envelope and does not mark it as now", () => {
    const summary = signingSummary("SEQUENTIAL", "VOIDED", [
      signer("A", "NOTIFIED", 1),
    ]);
    expect(summary.heading).toBe("Did not sign");
    expect(summary.groups).toEqual([{ label: "Step 1", names: ["A"] }]);
  });

  it("says everyone has signed, with no groups", () => {
    expect(
      signingSummary("PARALLEL", "COMPLETED", [
        signer("A", "SIGNED"),
        signer("B", "SIGNED"),
      ]),
    ).toEqual({
      total: 2,
      signed: 2,
      heading: "Everyone has signed",
      groups: [],
    });
  });

  it("says not signed when a signer declined and the rest have signed, with a declined group", () => {
    const summary = signingSummary("PARALLEL", "IN_PROGRESS", [
      signer("A", "SIGNED"),
      signer("B", "DECLINED"),
    ]);
    expect(summary.heading).toBe("Not signed");
    expect(summary.groups).toEqual([{ label: "Declined", names: ["B"] }]);
  });
});
