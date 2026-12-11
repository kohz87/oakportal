import { describe, expect, it } from "vitest";
import { agreementFilterItems } from "./agreement-filter-items";
import { agreementsListHref } from "./agreements-list-href";
import { parseAgreementFilters } from "./parse-agreement-filters";

describe("parseAgreementFilters", () => {
  it("reads the search, status and renewing filter, trimming the search", () => {
    expect(parseAgreementFilters({ q: "  kopi ", status: "draft", renewing: "soon" })).toEqual({ q: "kopi", status: "draft", renewing: true });
  });
  it("drops unknown or blank values", () => {
    const filters = parseAgreementFilters({ status: "bogus", renewing: "yes", q: "  " });
    expect(filters.q).toBeUndefined();
    expect(filters.status).toBeUndefined();
    expect(filters.renewing).toBeUndefined();
  });
  it("takes the first value when a parameter repeats", () => {
    expect(parseAgreementFilters({ status: ["terminated", "draft"] }).status).toBe("terminated");
  });
});

describe("agreementsListHref", () => {
  it("is the plain list with no filters", () => {
    expect(agreementsListHref({})).toBe("/money/agreements");
  });
  it("encodes the search and lists the set filters", () => {
    expect(agreementsListHref({ q: "a & b", status: "cancelled-draft", renewing: true })).toBe(
      "/money/agreements?q=a+%26+b&status=cancelled-draft&renewing=soon",
    );
  });
});

describe("agreementFilterItems", () => {
  it("gives a removable chip for the status and the renewing filter, status first", () => {
    expect(agreementFilterItems({ q: "kopi", status: "draft", renewing: true })).toEqual([
      { key: "status", label: "Status: Draft", href: "/money/agreements?q=kopi&renewing=soon" },
      { key: "renewing", label: "Renewing soon", href: "/money/agreements?q=kopi&status=draft" },
    ]);
  });
  it("has no chips with no filters", () => {
    expect(agreementFilterItems({})).toEqual([]);
  });
});
