import { describe, expect, it } from "vitest";
import { isCertificateId, newCertificateId } from "./certificate-id";
import { maskEmail } from "./mask-email";

describe("certificate id", () => {
  it("makes IDs in the printed OAK-XXXX-XXXX form", () => {
    for (let i = 0; i < 20; i++) expect(isCertificateId(newCertificateId())).toBe(true);
  });
  it("accepts the prototype ID and rejects look-alike characters", () => {
    expect(isCertificateId("OAK-7F3K-29QD")).toBe(true);
    expect(isCertificateId("OAK-0O1I-2345")).toBe(false);
  });
});

describe("maskEmail", () => {
  it("keeps the first letter and the domain", () => {
    expect(maskEmail("meiling.tan@kopilane.example")).toBe("m****@kopilane.example");
    expect(maskEmail(null)).toBe("");
  });
});
