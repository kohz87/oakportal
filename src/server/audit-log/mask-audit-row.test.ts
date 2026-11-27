import { describe, expect, it } from "vitest";
import { maskAuditRow } from "./mask-audit-row";

describe("maskAuditRow", () => {
  it("masks a foreign passport number under identificationNumber in the before and after snapshots, whatever its shape", () => {
    const row = maskAuditRow({
      summary: "Changed the contact",
      before: { fullName: "Mei Ling Tan", identificationNumber: "E7654321" },
      after: { fullName: "Mei Ling Tan", identification_number: "K1234567A", nested: { validNumber: "ABC123456" }, idNumber: { from: "X9876543", to: ["K1234567A"] } },
    });
    expect(row.before).toEqual({ fullName: "Mei Ling Tan", identificationNumber: "••••" });
    expect(row.after).toEqual({
      fullName: "Mei Ling Tan",
      identification_number: "K••••567A",
      nested: { validNumber: "ABC123456" },
      idNumber: { from: "••••", to: ["K••••567A"] },
    });
  });

  it("masks an NRIC in the summary and a passport after its label", () => {
    expect(maskAuditRow({ summary: "Set S8812345D, Passport No: K1234567A" }).summary).toBe("Set S••••345D, Passport No: K••••567A");
  });
});
