import { describe, expect, it } from "vitest";
import { matchFieldSearch } from "./match-field-search";

const field = { label: "ZZ UX TEST Passport copy", key: "zz_passport", type: "FILE_UPLOAD" as const };

describe("matchFieldSearch", () => {
  it("matches part of the label, ignoring case", () => {
    expect(matchFieldSearch(field, "passport")).toBe(true);
    expect(matchFieldSearch(field, "PASSPORT COPY")).toBe(true);
    expect(matchFieldSearch(field, "visa")).toBe(false);
  });

  it("matches the key", () => {
    expect(matchFieldSearch(field, "zz_pass")).toBe(true);
  });

  it("matches the type's name", () => {
    expect(matchFieldSearch(field, "upload")).toBe(true);
  });

  it("matches every question for a blank query", () => {
    expect(matchFieldSearch(field, "")).toBe(true);
    expect(matchFieldSearch(field, "   ")).toBe(true);
  });

  it("matches the text of a label with tags, not the tags", () => {
    const faq = { label: "<p>ZZ UX TEST <b>Common</b> questions</p>", key: "zz_faq", type: "PARAGRAPH" as const };
    expect(matchFieldSearch(faq, "common questions")).toBe(true);
    expect(matchFieldSearch(faq, "<b>")).toBe(false);
  });

  it("matches a question with no label by its key", () => {
    expect(matchFieldSearch({ label: null, key: "zz_nolabel", type: "HIDDEN" }, "nolabel")).toBe(true);
  });
});
