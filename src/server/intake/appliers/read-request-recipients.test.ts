import { describe, expect, it } from "vitest";
import { readRequestRecipients } from "./read-request-recipients";

describe("readRequestRecipients", () => {
  it("reads contact ids only, ignoring any stored name or email", () => {
    expect(readRequestRecipients([{ contactId: "c1", name: "Mei Ling Tan", email: "mei.ling@kopilane.example" }, { contactId: "c2" }])).toEqual([
      { contactId: "c1" },
      { contactId: "c2" },
    ]);
  });

  it("ignores anything that is not an object with a contactId", () => {
    expect(readRequestRecipients("c1")).toEqual([]);
    expect(readRequestRecipients([null, "c1", { email: "a@b.test" }, { contactId: 5 }])).toEqual([]);
  });
});
