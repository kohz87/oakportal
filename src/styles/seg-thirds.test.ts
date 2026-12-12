import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const controls = readFileSync(join(__dirname, "controls.css"), "utf8");

// The Billing status tabs wrap three to a line on a phone, each line filled evenly, so the last tab never sits alone.
describe("segmented control thirds styles", () => {
  it("gives the buttons of a thirds control 30% of the line on phones", () => {
    expect(controls).toContain("@media(max-width:600px){.seg.seg-thirds button,.seg.seg-thirds a{flex:1 1 30%}}");
  });
});
