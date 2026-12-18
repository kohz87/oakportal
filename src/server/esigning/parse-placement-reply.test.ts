import { describe, expect, it } from "vitest";
import { parsePlacementReply } from "./parse-placement-reply";

const good = { document: "D1", signer: "S1", page: 2, x: 72, y: 640 };

describe("parsePlacementReply", () => {
  it("reads JSON inside a code fence", () => {
    const text = "Here you go:\n```json\n" + JSON.stringify({ fields: [good] }) + "\n```";
    expect(parsePlacementReply(text)).toEqual([good]);
  });

  it("returns null for text that is not JSON", () => {
    expect(parsePlacementReply("I could not find any signature blocks.")).toBeNull();
    expect(parsePlacementReply('{"fields": [')).toBeNull();
  });

  it("returns null when there is no fields list", () => {
    expect(parsePlacementReply(JSON.stringify({ places: [good] }))).toBeNull();
    expect(parsePlacementReply(JSON.stringify({ fields: "D1" }))).toBeNull();
  });

  it("drops one bad item and keeps the good ones", () => {
    const text = JSON.stringify({ fields: [good, { document: "D1", signer: "S1", page: 0, x: 1, y: 1 }, { ...good, x: "72" }] });
    expect(parsePlacementReply(text)).toEqual([good]);
  });

  it("returns an empty list for an empty list", () => {
    expect(parsePlacementReply(JSON.stringify({ fields: [] }))).toEqual([]);
  });
});
