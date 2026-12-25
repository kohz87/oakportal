import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { FIELD_GROUND } from "@/lib/templates/field-look/field-ground";

const css = (name: string) => readFileSync(join(process.cwd(), "src/styles", name + ".css"), "utf8");
const light = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255).map((one) => (one <= 0.03928 ? one / 12.92 : ((one + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
const contrast = (one: string, two: string) => {
  const [low, high] = [light(one), light(two)].sort((a, b) => a - b);
  return (high! + 0.05) / (low! + 0.05);
};
const token = (name: string, theme: 0 | 1) => new RegExp("--" + name + ":light-dark\\((#\\w{6}),(#\\w{6})\\)").exec(css("tokens"))![theme + 1]!;

// The marks of a document that is being edited: orange for what is to be filled in, green for what is.
describe("the orange and green marks of the live editor", () => {
  it.each([["light", 0], ["dark", 1]] as const)("read well in the %s theme: the words, and the edge of a box", (_name, theme) => {
    for (const [front, back] of [["orange", "card"], ["orange", "orangeBg"], ["green", "card"], ["green", "greenBg"], ["orange", "bg"]]) expect(contrast(token(front!, theme), token(back!, theme)), front + " on " + back).toBeGreaterThanOrEqual(4.5);
  });

  it("read well on the page, which is white in both themes", () => {
    const page = css("templates");
    const blank = /\.oak-field-blank\{--ground:(#\w{6});color:(#\w{6});border-bottom:2px dashed (#\w{6})\}/.exec(page)!;
    expect(contrast(blank[1]!, blank[2]!)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(blank[3]!, "#FFFFFF")).toBeGreaterThanOrEqual(3);
    expect(contrast(/\.oak-field-filled\{--ground:(#\w{6})\}/.exec(page)![1]!, "#18181B")).toBeGreaterThanOrEqual(4.5);
  });

  it("are the same in a template, whose codes read well too, and in its previews", () => {
    const page = css("templates");
    const [, ground, ink] = /\.tpl-token\{background:(#\w{6});color:(#\w{6});/.exec(page)!;
    expect(contrast(ground!, ink!)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(/\.tpl-token-each\{border-bottom:1\.5px dotted (#\w{6})\}/.exec(page)![1]!, "#DCFCE7")).toBeGreaterThanOrEqual(3);
    // No second ground for a field, and no typewriter letters.
    expect(page).not.toMatch(/\.tpl-token[^{]*\{[^}]*(?:font-family|violet)/);
    expect(FIELD_GROUND).toContain("background:" + /\.oak-field-filled\{--ground:(#\w{6})\}/.exec(page)![1]!);
  });
});
