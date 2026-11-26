import { describe, expect, it } from "vitest";
import { pickPrimaryDetails } from "./pick-primary-details";

describe("pickPrimaryDetails", () => {
  it("keeps the first email and first phone of each contact", () => {
    const map = pickPrimaryDetails([
      { contactId: "c1", detailType: "EMAIL", value: "mei.ling@example.com" },
      { contactId: "c1", detailType: "EMAIL", value: "other@example.com" },
      { contactId: "c1", detailType: "PHONE", value: "+65 6000 0001" },
      { contactId: "c2", detailType: "WEBSITE", value: "https://example.com" },
      { contactId: null, detailType: "EMAIL", value: "company@example.com" },
    ]);
    expect(map.get("c1")).toEqual({ email: "mei.ling@example.com", phone: "+65 6000 0001" });
    expect(map.get("c2")).toEqual({ email: null, phone: null });
    expect(map.size).toBe(2);
  });
});
