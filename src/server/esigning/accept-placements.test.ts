import { describe, expect, it } from "vitest";
import { acceptPlacements } from "./accept-placements";
import type { PlacedBox, PlacementProposal } from "./placement-types";

const documents = new Map([["D1", { id: "doc-1", pages: new Map([[1, { width: 595, height: 842 }]]) }]]);
const signers = new Map([
  ["S1", "rec-1"],
  ["S2", "rec-2"],
]);
const proposal = (overrides: Partial<PlacementProposal> = {}): PlacementProposal => ({
  document: "D1",
  signer: "S1",
  page: 1,
  x: 72,
  y: 640,
  ...overrides,
});
const run = (proposals: PlacementProposal[], placed: PlacedBox[] = []) => acceptPlacements({ proposals, documents, signers, placed });
const box = (recipientId: string, type: string, x: number, y: number, w: number, h: number, pageNumber = 1): PlacedBox => ({
  documentId: "doc-1",
  recipientId,
  type,
  pageNumber,
  rect: { xPercent: x, yPercent: y, widthPercent: w, heightPercent: h },
});

describe("acceptPlacements", () => {
  it("a good proposal becomes a signature with a date beside it, as fractions of the page", () => {
    const result = run([proposal()]);
    expect(result).toHaveLength(2);
    const signature = result.find((entry) => entry.type === "SIGNATURE")!;
    const date = result.find((entry) => entry.type === "DATE_SIGNED")!;
    expect(signature).toMatchObject({ documentId: "doc-1", recipientId: "rec-1", pageNumber: 1 });
    expect(signature.rect.xPercent).toBeCloseTo(0.121, 4);
    expect(signature.rect.yPercent).toBeCloseTo(0.7601, 4);
    expect(signature.rect.widthPercent).toBe(0.3);
    expect(signature.rect.heightPercent).toBe(0.06);
    expect(date.rect.widthPercent).toBe(0.2);
    expect(date.rect.xPercent).toBeCloseTo(0.441, 4);
    expect(date.rect.yPercent).toBeCloseTo(0.7601, 4);
  });

  it("drops an unknown signer", () => {
    expect(run([proposal({ signer: "S9" })])).toEqual([]);
  });

  it("drops an unknown document", () => {
    expect(run([proposal({ document: "D9" })])).toEqual([]);
  });

  it("drops page 0 and a page past the end", () => {
    expect(run([proposal({ page: 0 })])).toEqual([]);
    expect(run([proposal({ page: 2 })])).toEqual([]);
  });

  it("drops boxes off the right edge, the bottom edge, or left of the page", () => {
    expect(run([proposal({ x: 500 })])).toEqual([]);
    expect(run([proposal({ y: 800 })])).toEqual([]);
    expect(run([proposal({ x: -5 })])).toEqual([]);
  });

  it("keeps a box that fits exactly at the right edge", () => {
    // 0.7 of 595 is 416.5; with the box 0.3 wide that is exactly the page edge.
    const result = run([proposal({ x: 416.5 })]);
    expect(result.find((entry) => entry.type === "SIGNATURE")).toBeDefined();
  });

  it("two signers on one spot: the first is kept, the second overlaps and is dropped", () => {
    const result = run([proposal({ signer: "S1" }), proposal({ signer: "S2" })]);
    expect(result.some((entry) => entry.recipientId === "rec-2")).toBe(false);
    expect(result.some((entry) => entry.recipientId === "rec-1" && entry.type === "SIGNATURE")).toBe(true);
  });

  it("drops a box that overlaps a field already placed", () => {
    const result = run([proposal()], [box("rec-9", "TEXT", 0.1, 0.75, 0.3, 0.06)]);
    expect(result).toEqual([]);
  });

  it("skips a pair that already has a signature", () => {
    expect(run([proposal()], [box("rec-1", "SIGNATURE", 0.6, 0.1, 0.3, 0.06)])).toEqual([]);
  });

  it("does not add a second date when the pair already has one", () => {
    const result = run([proposal()], [box("rec-1", "DATE_SIGNED", 0.6, 0.1, 0.2, 0.06)]);
    expect(result.map((entry) => entry.type)).toEqual(["SIGNATURE"]);
  });

  it("drops a second proposal for the same pair on the same page", () => {
    const result = run([proposal(), proposal({ x: 300 })]);
    expect(result.filter((entry) => entry.type === "SIGNATURE")).toHaveLength(1);
  });

  it("gives the signature alone when there is no room for a date", () => {
    // The beside and below spots for the date are both covered by other fields; the signature spot itself is clear.
    const result = run(
      [proposal()],
      [box("rec-9", "TEXT", 0.43, 0.755, 0.57, 0.145), box("rec-9", "TEXT", 0.1, 0.8235, 0.35, 0.1765)],
    );
    expect(result.map((entry) => entry.type)).toEqual(["SIGNATURE"]);
  });
});
