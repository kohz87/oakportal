import { describe, expect, it } from "vitest";
import { trapTargets } from "./trap-targets";

const element = (name: string, contains = false) => ({ name, contains: () => contains }) as unknown as HTMLElement;

describe("trapTargets", () => {
  it("holds the whole page, top bar included, under an ordinary panel", () => {
    const asked: string[] = [];
    const root = { querySelectorAll: (selector: string) => (asked.push(selector), [element("main"), element("wrapper", true)]) };
    const found = trapTargets(root, { hasAttribute: () => false } as unknown as HTMLElement);
    expect(asked[0]).toContain("header.top");
    expect(found.map((item) => (item as unknown as { name: string }).name)).toEqual(["main"]);
  });
  it("leaves the top bar alone for a panel marked data-keep-top-bar", () => {
    const asked: string[] = [];
    const root = { querySelectorAll: (selector: string) => (asked.push(selector), [element("page")]) };
    trapTargets(root, { hasAttribute: (name: string) => name === "data-keep-top-bar" } as unknown as HTMLElement);
    expect(asked[0]).toContain(":not(header.top)");
    expect(asked[0]).not.toMatch(/(^|, )header\.top/);
  });
});
