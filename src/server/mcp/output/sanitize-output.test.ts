import { describe, expect, it } from "vitest";
import { sanitizeOutput } from "./sanitize-output";

describe("sanitizeOutput", () => {
  it("drops secret columns keeps public UENs and masks ID numbers to their last four characters", () => {
    const out = sanitizeOutput({
      id: "c1",
      uen: "201912345K",
      idNumberHash: "abc",
      idNumberEncrypted: "xyz",
      publicTokenHash: "def",
      nested: [{ idNumber: "S1234567D", name: "Mei Ling Tan" }],
    });
    expect(out).toEqual({ id: "c1", uen: "201912345K", nested: [{ idNumber: "••••567D", name: "Mei Ling Tan" }] });
  });

  it("masks NRIC/FIN-shaped text anywhere in a result the way a contact's ID number is shown", () => {
    const out = sanitizeOutput({ answers: { director: "NRIC S8812345D", lines: ["g1234567x"] }, name: "Mei Ling Tan" });
    expect(out).toEqual({ answers: { director: "NRIC S••••345D", lines: ["G••••567X"] }, name: "Mei Ling Tan" });
  });

  it("masks a foreign passport number under identificationNumber or id_number whatever its shape, but not look-alike keys", () => {
    const out = sanitizeOutput({
      contact: { identificationNumber: "K1234567A", id_number: "E7654321", validNumber: "ABC123456", idNumberLast4: "567A" },
      list: [{ passportNumber: "X9876543B" }],
    });
    expect(out).toEqual({
      contact: { identificationNumber: "••••567A", id_number: "••••4321", validNumber: "ABC123456", idNumberLast4: "567A" },
      list: [{ passportNumber: "••••543B" }],
    });
  });

  it("turns BigInt into text and Dates into ISO strings", () => {
    const out = sanitizeOutput({ cents: BigInt(120000), at: new Date("2026-11-27T00:00:00.000Z") });
    expect(out).toEqual({ cents: "120000", at: "2026-11-27T00:00:00.000Z" });
  });
});
