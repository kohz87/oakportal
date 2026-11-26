import { describe, expect, it } from "vitest";
import { sourceIdFor } from "./source-id-for";

const none = { vaultDocumentId: null, generatedDocumentId: null, storedFileId: null, sharePointItemId: null };

describe("sourceIdFor", () => {
  it("picks the id that matches the source kind", () => {
    expect(sourceIdFor({ ...none, sourceKind: "VAULT", vaultDocumentId: "v1" })).toBe("v1");
    expect(sourceIdFor({ ...none, sourceKind: "GENERATED", generatedDocumentId: "g1" })).toBe("g1");
    expect(sourceIdFor({ ...none, sourceKind: "UPLOAD", storedFileId: "f1" })).toBe("f1");
    expect(sourceIdFor({ ...none, sourceKind: "SHAREPOINT", sharePointItemId: "s1" })).toBe("s1");
  });
  it("returns null when the matching id is missing", () => {
    expect(sourceIdFor({ ...none, sourceKind: "VAULT" })).toBeNull();
  });
});
