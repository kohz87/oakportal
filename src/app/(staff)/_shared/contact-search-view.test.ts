import { describe, expect, it } from "vitest";
import { contactSearchView, type ContactSearch } from "./contact-search-view";

const TAN: ContactSearch = { text: "Tan", rows: [{ id: "k1", name: "ZZ UX TEST Tan", email: null }], failed: false };

describe("contactSearchView", () => {
  it("shows the rows that answer the text in the box", () => {
    expect(contactSearchView(TAN, " Tan ")).toEqual({ rows: TAN.rows, note: null });
  });

  it("shows nothing to click once the text has moved on from the last answer", () => {
    expect(contactSearchView(TAN, "Tan M")).toEqual({ rows: [], note: null });
    expect(contactSearchView(TAN, "")).toEqual({ rows: [], note: null });
  });

  it("says no contact matches only for the searched text", () => {
    const none = { ...TAN, rows: [] };
    expect(contactSearchView(none, "Tan").note).toBe("No contact matches.");
    expect(contactSearchView(none, "Tana").note).toBeNull();
  });

  it("says the search failed, not that nothing matches", () => {
    expect(contactSearchView({ text: "Tan", rows: [], failed: true }, "Tan").note).toBe("Could not search. Try again.");
  });
});
