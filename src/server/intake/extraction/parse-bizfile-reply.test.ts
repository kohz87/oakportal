import { describe, expect, it } from "vitest";
import { parseBizfileReply } from "./parse-bizfile-reply";

const GOOD = {
  name: "Kopi Lane Holdings Pte. Ltd.",
  uen: "201812345k",
  entityType: "PRIVATE_LIMITED",
  status: "LIVE",
  incorporationDate: "2018-06-01",
  registrationDate: "",
  primarySsicCode: "62010",
  primarySsicDescription: "Computer programming",
  registeredAddress: { block: "12", streetName: "Kopi Lane", level: "03", unit: "", buildingName: null, postalCode: "049483" },
  directors: [{ name: "Mei Ling Tan", idNumber: "S1234567D" }],
};

describe("parseBizfileReply", () => {
  it("reads a fenced JSON reply and turns blank strings into nothing", () => {
    const result = parseBizfileReply("Here it is:\n```json\n" + JSON.stringify(GOOD) + "\n```");
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.name).toBe("Kopi Lane Holdings Pte. Ltd.");
    expect(result.value.registrationDate).toBeNull();
    expect(result.value.registeredAddress?.unit).toBeNull();
  });

  it("drops officers and ID numbers, which the schema does not read", () => {
    const result = parseBizfileReply(JSON.stringify(GOOD));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(JSON.stringify(result.value)).not.toContain("S1234567D");
    expect(result.value).not.toHaveProperty("directors");
  });

  it("refuses a reply that is not JSON", () => {
    expect(parseBizfileReply("I could not read the file.")).toEqual({ ok: false });
  });

  it("refuses an unknown entity type", () => {
    expect(parseBizfileReply(JSON.stringify({ ...GOOD, entityType: "CO-OP" })).ok).toBe(false);
  });

  it("refuses a bad postal code", () => {
    const bad = { ...GOOD, registeredAddress: { ...GOOD.registeredAddress, postalCode: "1234" } };
    expect(parseBizfileReply(JSON.stringify(bad)).ok).toBe(false);
  });
});
