import { describe, expect, it } from "vitest";
import { buildPlacementMessages, PLACEMENT_TEXT_LIMIT } from "./build-placement-messages";
import { groupTextLines } from "./group-text-lines";
import type { PageLines } from "./placement-types";

const page = (pageNumber: number, lines: { x: number; y: number; text: string }[]): PageLines => ({
  pageNumber,
  width: 595,
  height: 842,
  lines,
});
const bigLines = (count: number, prefix: string) =>
  Array.from({ length: count }, (_, index) => ({ x: 72, y: index * 10, text: prefix + " " + "x".repeat(80) + " " + index }));

describe("buildPlacementMessages", () => {
  it("names the signers and the documents by ref, with page text and positions", () => {
    const result = buildPlacementMessages(
      [{ ref: "D1", pages: [page(1, [{ x: 72, y: 640, text: "Signed by ZZ UX TEST Signer" }])] }],
      [{ ref: "S1", name: "ZZ UX TEST Signer", role: "Director" }],
    );
    const user = result.messages[1]!.content;
    expect(user).toContain("S1: ZZ UX TEST Signer (Director)");
    expect(user).toContain("Document D1");
    expect(user).toContain("Page 1 (595 x 842, box 179 x 51)");
    expect(user).toContain("72,640 Signed by ZZ UX TEST Signer");
    expect(result.pageCount).toBe(1);
  });

  it("masks an ID-number-shaped string in page text", () => {
    const result = buildPlacementMessages(
      [{ ref: "D1", pages: [page(1, [{ x: 72, y: 100, text: "ID S1234567D example" }])] }],
      [{ ref: "S1", name: "ZZ UX TEST", role: null }],
    );
    expect(result.messages[1]!.content).toContain("[ID]");
    expect(result.messages[1]!.content).not.toContain("S1234567D");
  });

  it("masks an ID number that the PDF holds as two touching pieces", () => {
    const lines = groupTextLines([
      { x: 72, y: 100, width: 30, text: "S1234" },
      { x: 102.2, y: 100, width: 24, text: "567D" },
    ]);
    const result = buildPlacementMessages([{ ref: "D1", pages: [page(1, lines)] }], [{ ref: "S1", name: "ZZ UX TEST", role: null }]);
    expect(result.messages[1]!.content).toContain("72,100 [ID]");
    expect(result.messages[1]!.content).not.toContain("567D");
  });

  it("masks an ID number that a word touches", () => {
    const lines = groupTextLines([
      { x: 72, y: 100, width: 50, text: "S1234567D" },
      { x: 122.2, y: 100, width: 40, text: "Director" },
    ]);
    const result = buildPlacementMessages([{ ref: "D1", pages: [page(1, lines)] }], [{ ref: "S1", name: "ZZ UX TEST", role: null }]);
    expect(result.messages[1]!.content).toContain("72,100 [ID] Director");
    expect(result.messages[1]!.content).not.toContain("1234567");
  });

  it("cuts text over the limit from the front, keeping the last page", () => {
    const pages = Array.from({ length: 40 }, (_, index) => page(index + 1, bigLines(20, "Page " + (index + 1))));
    const result = buildPlacementMessages([{ ref: "D1", pages }], [{ ref: "S1", name: "ZZ UX TEST", role: null }]);
    expect(result.characters).toBeLessThanOrEqual(PLACEMENT_TEXT_LIMIT);
    expect(result.sent[0]!.pageNumbers).toContain(40);
    expect(result.sent[0]!.pageNumbers).not.toContain(1);
  });

  it("gives the second document its share of the limit", () => {
    const pages = Array.from({ length: 40 }, (_, index) => page(index + 1, bigLines(20, "A")));
    const result = buildPlacementMessages(
      [
        { ref: "D1", pages },
        { ref: "D2", pages: [page(1, [{ x: 72, y: 100, text: "Second document" }])] },
      ],
      [{ ref: "S1", name: "ZZ UX TEST", role: null }],
    );
    expect(result.sent.find((entry) => entry.ref === "D2")!.pageNumbers).toEqual([1]);
    expect(result.messages[1]!.content).toContain("Second document");
  });

  it("keeps the bottom lines of one oversized page", () => {
    const lines = bigLines(900, "Line");
    const result = buildPlacementMessages([{ ref: "D1", pages: [page(1, lines)] }], [{ ref: "S1", name: "ZZ UX TEST", role: null }]);
    expect(result.sent[0]!.pageNumbers).toEqual([1]);
    expect(result.messages[1]!.content).toContain(" 899");
    expect(result.characters).toBeLessThanOrEqual(PLACEMENT_TEXT_LIMIT);
  });

  it("counts what is really sent", () => {
    const result = buildPlacementMessages(
      [{ ref: "D1", pages: [page(1, [{ x: 1, y: 1, text: "One" }]), page(2, [{ x: 1, y: 1, text: "Two" }])] }],
      [],
    );
    expect(result.pageCount).toBe(2);
    expect(result.sent).toEqual([{ ref: "D1", pageNumbers: [1, 2] }]);
    expect(result.characters).toBeGreaterThan(0);
  });
});
