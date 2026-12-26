import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ScopeProblemsCard } from "./ScopeProblemsCard";

vi.mock("./TakeCurrentScopeButton", async () => {
  const { createElement } = await import("react");
  return { TakeCurrentScopeButton: () => createElement("button", null, "See the current wording") };
});

const offer = { version: 5, age: "The agreement has version 2. Setup has version 5: 124 days later.", html: "<p>ZZ UX TEST</p>" };
const row = { itemId: "i1", service: "ZZ UX TEST service", problem: "Its Word file has not been brought over from Oakcloud.", sectionId: "p1", offer };
const show = (over: Partial<Parameters<typeof ScopeProblemsCard>[0]> = {}) => renderToStaticMarkup(<ScopeProblemsCard agreementId="a1" problems={[row]} canTake isDraft canOpen {...over} />);

describe("ScopeProblemsCard", () => {
  it("names the service, the reason, how much later the current wording is, and offers it", () => {
    const html = show();
    for (const text of [row.service, row.problem, offer.age, "See the current wording", 'href="/setup/partials/p1"']) expect(html).toContain(text);
  });
  it("is not there when every scope prints", () => {
    expect(show({ problems: [] })).toBe("");
  });
  it("says that the wording of an agreement in force stays, instead of what Setup has", () => {
    const html = show({ canTake: false, isDraft: false });
    expect(html).toContain("its wording stays as it was agreed");
    expect(html).not.toMatch(/<button|124 days/);
  });
  it("offers nothing to a person who may only look, or when Setup has no wording", () => {
    expect(show({ canTake: false, canOpen: false })).not.toMatch(/<button|<a /);
    const html = show({ problems: [{ ...row, offer: null }] });
    expect(html).toContain("Setup has no wording to use instead.");
    expect(html).not.toContain("<button");
  });
});
