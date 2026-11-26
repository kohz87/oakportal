import { describe, expect, it } from "vitest";
import { contactListHref } from "./contact-list-href";

describe("contactListHref", () => {
  it("returns the bare list when nothing is set", () => {
    expect(contactListHref({})).toBe("/contacts");
  });

  it("keeps the search and type in the query and trims the search", () => {
    expect(contactListHref({ search: "  Tan ", type: "CORPORATE" })).toBe("/contacts?q=Tan&type=CORPORATE");
  });

  it("drops a blank search", () => {
    expect(contactListHref({ search: "   ", type: "" })).toBe("/contacts");
  });
});
