import { describe, expect, it } from "vitest";
import { generateCertificateId } from "./generate-certificate-id";

describe("generateCertificateId", () => {
  it("makes ids in the OAK-XXXX-XXXX shape without look-alike characters", () => {
    const ids = Array.from({ length: 50 }, () => generateCertificateId());
    for (const id of ids) expect(id).toMatch(/^OAK-[2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{4}$/);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
