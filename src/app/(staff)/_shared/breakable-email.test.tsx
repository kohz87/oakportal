import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { breakableEmail } from "./breakable-email";

describe("breakableEmail", () => {
  // The browser also wraps after a hyphen, so each part is kept whole and only the marked places are left.
  it("keeps each part whole, so it can break only after the @ or before a dot, never after a hyphen", () => {
    const html = renderToStaticMarkup(<>{breakableEmail("zz-ux@my-firm.example.test")}</>);
    expect(html).toBe('<span class="breakable-email"><span>zz-ux@</span><wbr/><span>my-firm</span><wbr/><span>.sg</span></span>');
    expect(readFileSync(join(process.cwd(), "src/styles/utilities.css"), "utf8")).toContain(".breakable-email > span { white-space: nowrap; }");
  });

  it("leaves a text without @ or dot whole, and adds no character to a copied address", () => {
    expect(renderToStaticMarkup(<>{breakableEmail("zz")}</>)).toBe('<span class="breakable-email"><span>zz</span></span>');
    expect(renderToStaticMarkup(<>{breakableEmail("a.b@c.d")}</>).replace(/<[^>]+>/g, "")).toBe("a.b@c.d");
  });
});
