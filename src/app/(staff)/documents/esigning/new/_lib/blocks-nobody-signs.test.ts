import { describe, expect, it } from "vitest";
import { blocksNobodySigns } from "./blocks-nobody-signs";

const block = (who: string, documentId = "d1", page = 1, personKey: string | null = null) => ({ key: who, documentId, who, personKey, page, lines: [] });
const documents = [{ envelopeDocumentId: "d1", name: "ZZ Resolution" }];

describe("blocksNobodySigns", () => {
  it("names each block with its document and page", () => {
    expect(blocksNobodySigns([block("Witness"), block("ZZ Tan, Director", "d1", 3)], documents, [{ contactId: "c9", officerId: null }])).toEqual(["Witness (ZZ Resolution, page 1)", "ZZ Tan, Director (ZZ Resolution, page 3)"]);
  });

  // Regression (M1b): it went by the name, so the block of another person of that name was not told either.
  it("leaves out one whose person was added by now, by the contact or the post, never by the name", () => {
    const blocks = [block("ZZ Tan, Director", "d1", 1, "officer:o1"), block("ZZ Tan, Shareholder", "d1", 1, "contact:c1"), block("ZZ Tan, Witness", "d1", 1, "shareholder:h1"), block("Witness")];
    const names = (contactId: string | null, officerId: string | null) => blocksNobodySigns(blocks, documents, [{ name: "ZZ Tan", contactId, officerId } as { contactId: string | null; officerId: string | null }]).map((line) => line.split(" (")[0]);
    expect(names("c1", null)).toEqual(["ZZ Tan, Director", "ZZ Tan, Witness", "Witness"]);
    expect(names(null, "o1")).toEqual(["ZZ Tan, Shareholder", "ZZ Tan, Witness", "Witness"]);
    expect(names(null, null)).toHaveLength(4);
  });
});
