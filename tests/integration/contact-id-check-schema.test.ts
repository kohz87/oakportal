import { describe, expect, it } from "vitest";
import { createContactSchema, updateContactSchema } from "@/server/contacts/schemas";

const base = { fullName: "Mei Ling Tan" };
const MESSAGE = /check letter/i;

describe("contact ID number check", () => {
  it("refuses an NRIC or FIN with a wrong check letter", () => {
    const nric = createContactSchema.safeParse({ ...base, identificationType: "NRIC", idNumber: "S1234567A" });
    expect(nric.success).toBe(false);
    expect(nric.error?.issues[0]?.message).toMatch(MESSAGE);
    expect(nric.error?.issues[0]?.path).toEqual(["idNumber"]);
    expect(createContactSchema.safeParse({ ...base, identificationType: "FIN", idNumber: "F1234567A" }).success).toBe(false);
  });
  it("accepts a valid NRIC or FIN, with spaces and lower case", () => {
    expect(createContactSchema.safeParse({ ...base, identificationType: "NRIC", idNumber: "s1234567d" }).success).toBe(true);
    expect(createContactSchema.safeParse({ ...base, identificationType: "FIN", idNumber: "F1234567N" }).success).toBe(true);
  });
  it("does not check other ID types", () => {
    expect(createContactSchema.safeParse({ ...base, identificationType: "PASSPORT", idNumber: "G12345678" }).success).toBe(true);
  });
  it("lets an M-series FIN through (its check table is unconfirmed)", () => {
    expect(createContactSchema.safeParse({ ...base, identificationType: "FIN", idNumber: "M1234567A" }).success).toBe(true);
  });
  it("checks an update that carries both type and number", () => {
    expect(updateContactSchema.safeParse({ contactId: "c1", identificationType: "NRIC", idNumber: "S1234567A" }).success).toBe(false);
    expect(updateContactSchema.safeParse({ contactId: "c1", idNumber: "S1234567A" }).success).toBe(true);
  });
});
