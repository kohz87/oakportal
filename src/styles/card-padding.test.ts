import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Card padding is the same above a card's header and below its last line, and nothing under a card's last child adds to it.

type Rule = { file: string; media: string | null; selectors: string[]; body: string };

// Split on commas (or semicolons) that sit outside (), [] so :has(a,b) stays whole.
function splitTop(text: string, sep: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === "(" || c === "[") depth++;
    else if (c === ")" || c === "]") depth--;
    else if (c === sep && depth === 0) {
      parts.push(text.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(text.slice(start));
  return parts;
}

// Walk the sheet by brace depth. @media blocks recurse with their condition (whitespace removed).
function parseCss(text: string, file: string, media: string | null = null): Rule[] {
  const rules: Rule[] = [];
  const source = text.replace(/\/\*[\s\S]*?\*\//g, "");
  let i = 0;
  while (i < source.length) {
    const open = source.indexOf("{", i);
    if (open < 0) break;
    const prelude = source.slice(i, open).trim();
    let depth = 1;
    let j = open + 1;
    while (j < source.length && depth > 0) {
      if (source[j] === "{") depth++;
      else if (source[j] === "}") depth--;
      j++;
    }
    const body = source.slice(open + 1, j - 1);
    i = j;
    if (prelude.startsWith("@media")) {
      rules.push(...parseCss(body, file, prelude.slice("@media".length).replace(/\s+/g, "")));
    } else if (prelude) {
      rules.push({ file, media, selectors: splitTop(prelude, ",").map((s) => s.trim()), body: body.trim() });
    }
  }
  return rules;
}

const rules = readdirSync(__dirname)
  .filter((name) => name.endsWith(".css"))
  .flatMap((file) => parseCss(readFileSync(join(__dirname, file), "utf8"), file));

// One space, and none around combinators, so ".card > h2" and ".card>h2" compare equal.
const norm = (selector: string) => selector.replace(/\s+/g, " ").replace(/\s*([>+~])\s*/g, "$1").trim();

function declarations(body: string): Map<string, string> {
  const map = new Map<string, string>();
  for (const part of splitTop(body, ";")) {
    const colon = part.indexOf(":");
    if (colon < 0) continue;
    map.set(part.slice(0, colon).trim().toLowerCase(), part.slice(colon + 1).trim().replace(/\s*!important$/, ""));
  }
  return map;
}

// The 1 to 4 values of a margin or padding shorthand, as top, right, bottom, left.
function sides(value: string): [string, string, string, string] {
  const parts = value.trim().split(/\s+(?![^(]*\))/);
  const [t = "", r = t, b = t, l = r] = parts;
  return [t, r, b, l];
}

// The value a margin or padding sets on one side, from its longhand, its block shorthand or its shorthand. Undefined when none is set.
function sideOf(decls: Map<string, string>, prop: "margin" | "padding", side: "top" | "right" | "bottom" | "left"): string | undefined {
  const long = decls.get(prop + "-" + side);
  if (long !== undefined) return long;
  const block = decls.get(prop + "-block");
  if (block !== undefined && (side === "top" || side === "bottom")) {
    const [first = "", second = first] = block.trim().split(/\s+/);
    return side === "top" ? first : second;
  }
  const short = decls.get(prop);
  if (short === undefined) return undefined;
  return sides(short)[{ top: 0, right: 1, bottom: 2, left: 3 }[side]];
}

const isZero = (value: string) => /^0(px|em|rem)?$/.test(value.trim());

// Rules that may set a top margin on a card's heading or first child, as a negative line-up for a control. Each names the reason.
const TOP_ALLOWED: { file: string; selector: string; reason: string }[] = [
  { file: "controls.css", selector: ".card-h>.btn.sm", reason: "a small button in the heading is lined up with the title by a negative margin-block" },
  { file: "controls.css", selector: ".card-h>.btn-reason>.btn.sm", reason: "as .card-h>.btn.sm, when the button has a reason note" },
  { file: "controls.css", selector: ".card-h>.acts:has(>.btn.sm)", reason: "as .card-h>.btn.sm, when the buttons sit in an acts group" },
  { file: "controls.css", selector: ".card-h>.acts:has(>.btn-reason>.btn.sm)", reason: "as .card-h>.btn.sm, for a reason note inside an acts group" },
  { file: "companies.css", selector: ".card-h>.more-menu", reason: "a more-menu in the heading is lined up with the title by a negative margin-block" },
  { file: "companies.css", selector: ".card-h>.colsel", reason: "a column chooser in the heading is lined up as .card-h>.more-menu" },
  { file: "companies.css", selector: ".card-h>.acts:has(.colsel)", reason: "as .card-h>.colsel, inside an acts group" },
];

// Rules that may put space under a card's last child. Each names the reason. Each is a negative margin that cancels a row's own padding.
const LAST_CHILD_ALLOWED: { file: string; selector: string; reason: string }[] = [
  { file: "data.css", selector: ".card>.list:last-child:not(:has(>.li.boxed))", reason: "pulls the last row's own bottom padding into the card's padding" },
  { file: "data.css", selector: ".card>table.t:last-child", reason: "pulls the last table row's own bottom padding into the card's padding" },
  { file: "data.css", selector: ".card>.t-scroll:last-child", reason: "as .card>table.t:last-child, for a table in its scroll box" },
];

describe("card padding", () => {
  it("`.card` has the same padding above and below", () => {
    const cardRules = rules.filter((rule) => rule.media === null && rule.selectors.map(norm).includes(".card") && declarations(rule.body).has("padding"));
    expect(cardRules.length).toBeGreaterThan(0);
    for (const rule of cardRules) {
      const decls = declarations(rule.body);
      expect(sideOf(decls, "padding", "top")).toBe(sideOf(decls, "padding", "bottom"));
    }
  });

  it("a card's last child adds nothing under the padding", () => {
    const data = rules.filter((rule) => rule.file === "data.css");
    const sets = (selector: string, prop: string, value: string, media: boolean = false) =>
      data.some((rule) => (rule.media !== null) === media && rule.selectors.map(norm).includes(selector) && declarations(rule.body).get(prop) === value);
    expect(sets(".card>:last-child", "margin-bottom", "0")).toBe(true);
    // The last list row and the last table row keep their own padding (so a hover or a stripe stays even) and are pulled into the card's padding.
    expect(sets(".card>.list:last-child:not(:has(>.li.boxed))", "margin-bottom", "-12px")).toBe(true);
    expect(sets(".card>.t-scroll:last-child", "margin-bottom", "-13px", true)).toBe(true);
    expect(sets(".card>table.t:last-child", "margin-bottom", "-13px", true)).toBe(true);
  });

  it("on a phone a card that ends in a table pulls the last row card into its padding, and drops that row's divider", () => {
    const phone = rules.filter((rule) => rule.file === "data.css" && rule.media !== null && /max-width:(767\.98px|640px)/.test(rule.media));
    const margin = (media: RegExp) =>
      phone.filter((rule) => media.test(rule.media!) && rule.selectors.map(norm).includes(".card>.t-scroll:last-child")).map((rule) => declarations(rule.body).get("margin-bottom"));
    expect(margin(/767\.98px/)).toContain("-14px");
    expect(margin(/640px/)).toContain("-8px");
    expect(phone.some((rule) => rule.selectors.map(norm).includes("table.t tbody tr:last-child") && declarations(rule.body).get("border-bottom") === "0")).toBe(true);
  });

  it("no row's padding is cut off, so a hovered or striped last row stays even", () => {
    for (const rule of rules) {
      for (const selector of rule.selectors.map(norm)) {
        if (!/\.card/.test(selector) || !/(tr|td)(:last-child)?$|\.li(:not\(\.boxed\))?(:last-child)?$/.test(selector) || !/:last-child/.test(selector)) continue;
        expect({ selector, padding: sideOf(declarations(rule.body), "padding", "bottom") }).toEqual({ selector, padding: undefined });
      }
    }
  });

  it("a header with a small button is no taller than the plain one", () => {
    const rule = rules.find((r) => r.file === "controls.css" && r.media === null && r.selectors.map(norm).includes(".card-h>.btn.sm"))!;
    const [top = "0", bottom = top] = (declarations(rule.body).get("margin-block") ?? "0").split(/\s+/).map(parseFloat).map(String);
    const buttonHeight = 32;
    const heading = rules.filter((r) => r.selectors.map(norm).includes(".card-h h2")).map((r) => declarations(r.body).get("line-height")).find(Boolean);
    expect(buttonHeight + Number(top) + Number(bottom)).toBeLessThanOrEqual(17 * Number(heading) + 0.001);
  });

  it("the card title's line box is trimmed", () => {
    const values = rules
      .filter((rule) => rule.media === null && rule.selectors.map(norm).includes(".card-h h2"))
      .map((rule) => declarations(rule.body).get("line-height"))
      .filter((value): value is string => value !== undefined);
    expect(values.length).toBeGreaterThan(0);
    for (const value of values) expect(Number(value)).toBeLessThanOrEqual(1.3);
  });

  it("no rule puts space under a card's last child", () => {
    const offenders: string[] = [];
    for (const rule of rules) {
      const decls = declarations(rule.body);
      const bottoms = [sideOf(decls, "margin", "bottom"), sideOf(decls, "padding", "bottom")].filter((value): value is string => value !== undefined);
      if (bottoms.every(isZero)) continue;
      for (const selector of rule.selectors.map(norm)) {
        if (!/\.card(?![\w-])/.test(selector) || !/:last-(child|of-type)/.test(selector)) continue;
        if (LAST_CHILD_ALLOWED.some((entry) => entry.file === rule.file && entry.selector === selector)) continue;
        offenders.push(rule.file + " " + selector);
      }
    }
    expect(offenders).toEqual([]);
  });

  it("no rule puts a top margin on a card's heading or first child", () => {
    const offenders: string[] = [];
    for (const rule of rules) {
      const decls = declarations(rule.body);
      const top = sideOf(decls, "margin", "top");
      if (top === undefined || isZero(top)) continue;
      for (const selector of rule.selectors.map(norm)) {
        const heading = /^\.card-h(?![\w-])/.test(selector) || selector === ".card>h2" || /^\.card>:first-child$/.test(selector);
        if (!heading) continue;
        if (TOP_ALLOWED.some((entry) => entry.file === rule.file && entry.selector === selector)) continue;
        offenders.push(rule.file + " " + selector);
      }
    }
    expect(offenders).toEqual([]);
  });

  it("a `.card.flush` has equal padding above and below", () => {
    const flush = rules.filter((rule) => rule.media === null && rule.selectors.map(norm).includes(".card.flush"));
    expect(flush.length).toBeGreaterThan(0);
    for (const rule of flush) {
      const decls = declarations(rule.body);
      expect(sideOf(decls, "padding", "top")).toBeDefined();
      expect(sideOf(decls, "padding", "top")).toBe(sideOf(decls, "padding", "bottom"));
    }
  });
});
