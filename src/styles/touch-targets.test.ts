import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const css = (name: string) => readFileSync(join(__dirname, name), "utf8");

type Rule = { media: string | null; selectors: string[]; body: string };

const T = "(pointer:coarse)";

// Split on commas that sit outside (), [] so :where(a,b) and :is(a,b) stay whole.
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
function parseCss(text: string, media: string | null = null): Rule[] {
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
      rules.push(...parseCss(body, prelude.slice("@media".length).replace(/\s+/g, "")));
    } else if (prelude) {
      rules.push({
        media,
        selectors: splitTop(prelude, ",").map((s) => s.trim()),
        body: body.trim(),
      });
    }
  }
  return rules;
}

const touch = parseCss(css("touch.css"));
const controls = parseCss(css("controls.css"));

// The joined bodies of every rule with this exact selector in this media.
function declared(selector: string, media: string | null, rules: Rule[] = touch): string {
  return rules
    .filter((r) => r.media === media && r.selectors.includes(selector))
    .map((r) => r.body)
    .join(";");
}

const controlClasses = [
  ".btn", ".chip", ".seg button", ".seg a", ".ssn a", ".tabs a", ".tabs button", ".sn", ".pn-btn",
  ".iconbtn", ".me", ".dk", ".modal-x", ".date-input-btn", ".date-input-today", ".cal-day", ".cal-step", ".cal-today", ".pw-toggle", ".search-clear", ".toast-x",
  ".toast-act", ".t th a.th-sort", ".pop a", ".pop button", ".value-menu", ".co-fact-link", ".pal-item", ".cell-link", ".title-btn",
  ".ftool", ".mx-cell", ".s-sug button", ".search", ".coa-head", ".fs-top .btn", ".fs-nav .btn", ".esg-view-row .btn", ".esg-fields-step .acts .btn", ".btn.esg-auto-place", ".esg-doc-tab",
  ".fld-bar .btn", ".btn.esg-copy-btn", ".btn.sm.esg-copy-btn", ".esg-sig", "a.esg-layer-item", ".info-tip-btn", ".esg-x", ".info-tip>.btn.info-tip-btn",
];

describe("touch targets", () => {
  it("is the last sheet imported", () => {
    const imports = css("index.css")
      .split("\n")
      .filter((line) => /^@import/.test(line));
    expect(imports.at(-1)).toBe('@import "./touch.css";');
  });

  it("widens a signing field box's tap area to 44px on touch", () => {
    const body = declared(".sgn-box::after", T);
    expect(body).toContain("min-width:44px");
    expect(body).toContain("min-height:44px");
  });

  it.each(controlClasses)("gives %s 44px both ways on touch", (selector) => {
    const body = declared(selector, T);
    expect(body).toContain("min-width:44px");
    expect(body).toContain("min-height:44px");
  });

  it.each(["summary", "select", ".input", ".filter", ".filter input"])(
    "gives %s 44px height on touch",
    (selector) => {
      expect(declared(selector, T)).toContain("min-height:44px");
    },
  );

  it.each(["checkbox", "radio"])("gives %s a 44px tap area on touch", (type) => {
    expect(declared(`input[type=${type}]::after`, T)).toContain("width:44px");
    expect(declared(`input[type=${type}]::after`, T)).toContain("height:44px");
    expect(declared(`label:has(>input[type=${type}])`, T)).toContain("min-height:44px");
  });

  it("keeps the phone top bar's size and adds a tap area", () => {
    const phone = "(pointer:coarse)and(max-width:600px),(pointer:coarse)and(max-width:1100px)and(max-height:600px)";
    const selectors = [
      ".top>.search::before",
      ".top .top-pick-btn::before",
      ".top .sp .iconbtn::before",
      ".top .sp .me::before",
      ".top>.brand::before",
    ];
    for (const selector of selectors) {
      const body = declared(selector, phone);
      expect(body, selector).toContain("width:44px");
      expect(body, selector).toContain("height:44px");
    }
  });

  it("makes the e-sign field toolbar tall enough for its buttons on touch", () => {
    expect(declared(":root", T)).toContain("--fld-bar-h:48px");
  });

  it.each([".colsel .pop", ".filter-pop", ".more-menu .pop"])("opens %s below its 44px button on touch", (selector) => {
    expect(declared(selector, T)).toContain("top:48px");
  });

  it("makes permission grid rows as high as a tick box's tap area on touch", () => {
    expect(declared(".perm>*", T)).toContain("min-height:44px");
  });

  it("changes nothing for a mouse", () => {
    const unconditional = touch.filter((r) => r.media === null);
    expect(unconditional).toHaveLength(1);
    expect(unconditional[0].selectors).toEqual([".tick-hit"]);
    expect(unconditional[0].body).toBe("display:contents");
    for (const rule of touch.filter((r) => r.media !== null)) {
      for (const query of splitTop(rule.media ?? "", ",")) {
        expect(query, rule.selectors.join(",")).toContain(T);
      }
    }
  });

  it("leaves the mockup sizes in controls.css", () => {
    expect(declared(".btn", null, controls)).toContain("height:38px");
    expect(declared(".btn.sm", null, controls)).toContain("height:32px");
    expect(declared(".chip", null, controls)).toContain("height:34px");
    expect(declared(".seg button", null, controls)).toContain("height:32px");
    expect(declared(".seg a", null, controls)).toContain("height:32px");
  });
});
