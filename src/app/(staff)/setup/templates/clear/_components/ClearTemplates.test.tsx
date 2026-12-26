import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { ClearFacts, ClearSection, ClearTemplate } from "@/lib/templates/clear/clear-types";
import { ClearTemplates } from "./ClearTemplates";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }), unstable_rethrow: vi.fn() }));
vi.mock("../actions/clear-templates-action", () => ({ clearTemplatesAction: vi.fn() }));
vi.mock("../../../bin/_lib/use-moved-toast", () => ({ useMovedToast: () => vi.fn() }));

describe("Remove all but…", () => {
  const template = (id: string, more: Partial<ClearTemplate> = {}): ClearTemplate => ({ id, name: "ZZ " + id, category: "LETTER", isActive: true, word: false, prints: [], lock: null, suggested: null, ...more });
  const section = (id: string, more: Partial<ClearSection> = {}): ClearSection => ({ id, name: "ZZ " + id, category: "AGREEMENT", prints: [], lock: null, scopeOf: [], ...more });
  const facts = (more: Partial<ClearFacts> = {}): ClearFacts => ({
    templates: [template("agreement", { lock: "The service agreement letter" }), template("engagement", { suggested: "Named like an engagement letter" }), template("letter")],
    sections: [section("scope", { lock: "Scope of work of ZZ service" }), section("loose")],
    presets: [{ id: "p1", name: "ZZ preset", templateIds: ["letter"] }],
    drafts: [["letter"], ["agreement"]],
    automations: [],
    runs: [],
    ...more,
  });
  const boxes = (html: string) => (html.match(/<input type="checkbox"[^>]*>/g) ?? []).map((box) => [/checked/.test(box), /disabled/.test(box)]);

  it("shows what stays: locked ones ticked for good with why, a letter known by its name ticked but free, the rest unticked", () => {
    const html = renderToStaticMarkup(<ClearTemplates facts={facts()} />);
    expect(boxes(html)).toEqual([[true, true], [true, false], [false, false]]);
    // Also when its name comes last.
    expect(boxes(renderToStaticMarkup(<ClearTemplates facts={facts({ templates: facts().templates.reverse() })} />))).toEqual([[true, true], [true, false], [false, false]]);
    expect(html).toContain("The service agreement letter");
    expect(html).toContain("Named like an engagement letter");
  });

  it("says how much goes and what is touched, and asks for the word before the button works", () => {
    const html = renderToStaticMarkup(<ClearTemplates facts={facts()} />);
    expect(html).toMatch(/Templates<\/th><td>1<\/td><td>2<.*Sections<\/th><td>1<\/td><td>1</);
    expect(html).toContain("1 preset: says what is missing");
    expect(html).toContain("1 saved draft: goes on without the template");
    expect(html).toContain("Type REMOVE to go on");
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*>Move to recycle bin/);
  });

  it("names an automation that is on with a link, and then has no button", () => {
    const html = renderToStaticMarkup(<ClearTemplates facts={facts({ automations: [{ id: "a1", name: "ZZ Welcome", on: true, templateId: "letter" }] })} />);
    expect(html).toContain("ZZ Welcome is on and uses ZZ letter.");
    expect(html).toContain('href="/automations/a1"');
    expect(html).not.toContain("Type REMOVE");
  });
});
