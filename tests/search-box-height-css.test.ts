import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const rules = readdirSync("src/styles")
  .filter((file) => file.endsWith(".css"))
  .flatMap((file) => [...readFileSync(`src/styles/${file}`, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{([^{}]*)\}/g)])
  .map(([, selector, body]) => ({ selector: selector!.trim(), body: body! }));

const px = (body: string, property: string) => Number(new RegExp(`(?:^|;)\\s*${property}\\s*:\\s*(\\d+)px`).exec(body)?.[1] ?? NaN);

describe("search box height", () => {
  // In a column flex parent the .filter flex-basis (220px) applies to height, so only max-height keeps the box a pill.
  it("caps the shared box at its own height", () => {
    const body = rules.find((rule) => rule.selector === ".filter")!.body;
    expect(px(body, "height")).toBe(38);
    expect(px(body, "max-height")).toBe(38);
  });

  it("raises the cap wherever a box is made taller", () => {
    const taller = rules.filter((rule) => /\.filter$/.test(rule.selector) && px(rule.body, "height") > 38);
    expect(taller.length).toBeGreaterThan(0);
    for (const rule of taller) expect(px(rule.body, "max-height"), rule.selector).toBe(px(rule.body, "height"));
  });
});
