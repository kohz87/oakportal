import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { OrDivider } from "./OrDivider";

const esigning = readFileSync(join(process.cwd(), "src/styles/esigning.css"), "utf8");

describe("OrDivider", () => {
  it("renders a separator holding the word or", () => {
    expect(renderToStaticMarkup(<OrDivider />)).toBe('<div class="esg-or" role="separator"><span>or</span></div>');
  });

  it("is drawn with two lines either side of the word, from the tokens", () => {
    expect(esigning).toContain(".esg-or");
    expect(esigning).toMatch(/\.esg-or::before[^}]*var\(--hair\)/);
  });
});
