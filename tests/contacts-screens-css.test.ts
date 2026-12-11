import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Whitespace is ignored, so the rules may be written in either of the files' styles.
const squash = (text: string) => text.replace(/\s+/g, "");

describe("contacts screen layout rules", () => {
  it("lets a duplicate pair wrap so the names keep their width", () => {
    const css = squash(readFileSync("src/styles/contacts.css", "utf8"));
    for (const rule of [
      ".li.dup-row{flex-wrap:wrap;align-items:flex-start}",
      ".li.dup-row>.a{flex:1 1 260px}",
      ".li.dup-row>.acts{flex:1 1 320px;justify-content:flex-end}",
      ".dup-form>.input{flex:1 1 150px;width:auto;min-width:0}",
    ]) {
      expect(css).toContain(squash(rule));
    }
  });

  it("adds no margin of its own above the purpose ticks (the card already spaces them)", () => {
    const css = squash(readFileSync("src/styles/contacts.css", "utf8"));
    expect(css).toContain(squash(".contact-purposes{min-width:0}"));
    expect(css.match(/\.contact-purposes\{/g)).toHaveLength(1);
  });

  it("centres the Type label on its chips", () => {
    const css = squash(readFileSync("src/styles/filters.css", "utf8"));
    expect(css).toContain(squash(".chips>.filtered-by-label{align-self:center}"));
  });
});
