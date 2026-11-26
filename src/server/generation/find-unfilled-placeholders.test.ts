import { describe, expect, it } from "vitest";
import { findUnfilledPlaceholders } from "./find-unfilled-placeholders";

describe("findUnfilledPlaceholders", () => {
  it("lists each key left as a token, once", () => {
    const html = '<p>Dear {{contact.name}}, <span class="tpl-missing">{{company.name}}</span> and {{ contact.name }}</p>';
    expect(findUnfilledPlaceholders(html).sort()).toEqual(["company.name", "contact.name"]);
  });

  it("finds none in a filled document", () => {
    expect(findUnfilledPlaceholders("<p>Resolution for Kopi Lane Holdings</p>")).toEqual([]);
  });
});
