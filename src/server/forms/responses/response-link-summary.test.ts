import { describe, expect, it } from "vitest";
import { responseLinkSummary } from "./response-link-summary";

const NONE = { companyId: null, contactId: null };

describe("responseLinkSummary", () => {
  it("says what kind of record a response was linked to, naming none", () => {
    expect(responseLinkSummary(NONE, { companyId: "c1", contactId: null })).toBe(
      "Linked the response to a company",
    );
  });

  it("says a link was removed, and only the side that changed", () => {
    expect(responseLinkSummary({ companyId: "c1", contactId: "k1" }, { companyId: null, contactId: "k1" })).toBe(
      "Removed the company link from the response",
    );
  });

  it("gives one clause per side that changed", () => {
    expect(responseLinkSummary(NONE, { companyId: "c1", contactId: "k1" })).toBe(
      "Linked the response to a company; Linked the response to a contact",
    );
  });

  it("names a change that touched nothing visible, rather than an empty line", () => {
    expect(responseLinkSummary(NONE, NONE)).toBe("Changed the links on a form response");
  });
});
