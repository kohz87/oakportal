import { describe, expect, it, beforeEach, afterEach, vi } from "vitest";
import { buildIdNumberValue } from "@/server/forms/build-id-number-value";
import { buildContactPatch } from "./build-contact-patch";

vi.mock("@/lib/db/client", () => ({ db: {} }));

beforeEach(() => {
  process.env.ENCRYPTION_KEY = "ab".repeat(32);
});

afterEach(() => {
  delete process.env.ENCRYPTION_KEY;
});

describe("buildContactPatch", () => {
  it("leaves the ID number to its own applier and keeps other fields as they are", () => {
    const patch = buildContactPatch([
      { id: "1", fieldKey: "contact.fullName", incomingValue: "Mei Ling Tan" },
      { id: "2", fieldKey: "contact.identificationType", incomingValue: "NRIC" },
      { id: "3", fieldKey: "contact.idNumber", incomingValue: JSON.parse(JSON.stringify(buildIdNumberValue("S1234567D"))) },
      { id: "4", fieldKey: "company.name", incomingValue: "ignored" },
    ]);
    expect(patch).toEqual({ fullName: "Mei Ling Tan", identificationType: "NRIC" });
  });
});
