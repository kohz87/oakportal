import { describe, expect, it } from "vitest";
import { buildDocumentTitle } from "./build-document-title";
import { shortCompanyName } from "./short-company-name";

describe("shortCompanyName", () => {
  it("drops the company suffix", () => {
    expect(shortCompanyName("Kopi Lane Holdings Pte. Ltd.")).toBe("Kopi Lane Holdings");
    expect(shortCompanyName("Harbourline Logistics Pte Ltd")).toBe("Harbourline Logistics");
  });
});

describe("buildDocumentTitle", () => {
  it("joins template, company and the Singapore date", () => {
    const date = new Date("2026-11-27T02:00:00Z");
    expect(buildDocumentTitle("DR_Appointment of Corp Sec", "Kopi Lane Holdings Pte Ltd", date)).toBe(
      "DR_Appointment of Corp Sec - Kopi Lane Holdings - 27 Nov 2026",
    );
  });
});

