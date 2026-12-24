import { describe, expect, it } from "vitest";
import { formatIntakeFieldValue } from "./format-intake-field-value";
import { formatIntakeValue, NOT_ON_FILE } from "./format-intake-value";

describe("formatIntakeFieldValue onboarding keys", () => {
  it("keeps typed names and codes as they are", () => {
    expect(formatIntakeFieldValue("newCompany.name", "ACME")).toBe("ACME");
    expect(formatIntakeFieldValue("newCompany.uen", "202612345A")).toBe("202612345A");
    expect(formatIntakeFieldValue("service.add", "ACCOUNTING")).toBe("ACCOUNTING");
    expect(formatIntakeFieldValue("envelope.send", "SENT")).toBe("SENT");
  });

  it("still reads the company type and status as words", () => {
    expect(formatIntakeFieldValue("newCompany.entityType", "PRIVATE_LIMITED")).toBe("Private limited");
    expect(formatIntakeFieldValue("newCompany.status", "ACTIVE")).toBe("Active");
  });
});

describe("formatIntakeValue", () => {
  it("shows Not on file for an empty value", () => {
    expect(formatIntakeValue(null)).toBe(NOT_ON_FILE);
    expect(formatIntakeValue("")).toBe(NOT_ON_FILE);
  });

  it("shows an ISO day as a Singapore date", () => {
    expect(formatIntakeValue("2015-03-02")).toBe("2 Mar 2015");
    // A day that does not exist is shown as it was given, never as another day.
    expect(formatIntakeValue("2026-02-31")).toBe("2026-02-31");
  });

  it("reads enum names as words", () => {
    expect(formatIntakeValue("PRIVATE_LIMITED")).toBe("Private limited");
  });

  it("shows an address on one line with the postal code", () => {
    expect(
      formatIntakeValue({ block: "12", streetName: "Kopi Lane", level: "03", unit: "01", buildingName: null, postalCode: "049483" }),
    ).toBe("12, Kopi Lane, #03-01, Singapore 049483");
  });

  it("shows only the mask of an ID number, never the encrypted value", () => {
    expect(formatIntakeValue({ masked: "S••••567D", encrypted: "v1:abc" })).toBe("S••••567D");
  });
});
