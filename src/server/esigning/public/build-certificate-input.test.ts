import { describe, expect, it } from "vitest";
import { buildCertificateInput } from "./build-certificate-input";

describe("buildCertificateInput", () => {
  it("withholds the names of signers-only documents but keeps their hashes", () => {
    const bundle = {
      envelope: { title: "Loan", certificateId: "C1", deliveryMethod: "EMAIL" },
      companyName: "Kopi Lane Holdings Pte. Ltd.",
      recipients: [],
      events: [],
      documents: [
        { id: "d1", fileName: "Facility letter.pdf", pageCount: 2, originalHash: "o1", visibility: "EVERYONE" },
        { id: "d2", fileName: "Loan agreement - Mei Ling Tan.pdf", pageCount: 1, originalHash: "o2", visibility: "SIGNERS_ONLY" },
      ],
    };
    const input = buildCertificateInput(bundle as never, [{ documentId: "d1", signedSha256: "s1" }, { documentId: "d2", signedSha256: "s2" }], new Date());
    expect(input.documents.map((d) => d.fileName)).toEqual(["Facility letter.pdf", "Restricted document 1 (signers of that document only)"]);
    expect(input.documents[1]).toMatchObject({ originalSha256: "o2", signedSha256: "s2", pageCount: 1 });
  });

  it("passes the verification address through, and has none unless given one", () => {
    const bundle = { envelope: { title: "Loan", certificateId: "C1", deliveryMethod: "EMAIL" }, companyName: null, recipients: [], events: [], documents: [] };
    expect(buildCertificateInput(bundle as never, [], new Date()).verifyUrl).toBeNull();
    expect(buildCertificateInput(bundle as never, [], new Date(), "https://sign.example.test/verify/C1").verifyUrl).toBe("https://sign.example.test/verify/C1");
  });
});
