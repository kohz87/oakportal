import { describe, expect, it } from "vitest";
import { blocksNobodySigns } from "./blocks-nobody-signs";

const block = (who: string, documentId = "d1", page = 1) => ({ key: who, documentId, who, page, lines: [] });
const documents = [{ envelopeDocumentId: "d1", name: "ZZ Resolution" }];

describe("blocksNobodySigns", () => {
  it("names each block with its document and page", () => {
    expect(blocksNobodySigns([block("Witness"), block("ZZ Tan, Director", "d1", 3)], documents, [{ name: "ZZ Lim" }])).toEqual(["Witness (ZZ Resolution, page 1)", "ZZ Tan, Director (ZZ Resolution, page 3)"]);
  });

  it("leaves out one whose person was added by now, and only that one", () => {
    const names = (signer: string) => blocksNobodySigns([block("ZZ Tan, Director"), block("ZZ Tan Siti"), block("Witness")], documents, [{ name: signer }]).map((line) => line.split(" (")[0]);
    expect(names(" zz tan ")).toEqual(["ZZ Tan Siti", "Witness"]);
    expect(names("ZZ Tan Siti")).toEqual(["ZZ Tan, Director", "Witness"]);
    expect(names("")).toEqual(["ZZ Tan, Director", "ZZ Tan Siti", "Witness"]);
  });
});
