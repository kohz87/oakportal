import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CONVERTER_VERSION } from "@/lib/templates/oak-doc/to-tiptap/converter-version";
import Page from "./page";

const state = vi.hoisted(() => ({ word: true, create: true, file: "ready", made: [] as object[], conversion: null as object | null, older: null as object | null, active: false }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({ actor: "person" }) }));
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: async () => state.create }));
vi.mock("@/server/templates/get-template", () => ({ getTemplate: async () => ({ id: "t1", name: "ZZ letter", isActive: state.active, contentJson: state.word ? { oakDoc: {} } : { type: "doc" } }) }));
vi.mock("@/server/templates/find-word-template-states", () => ({ findWordTemplateStates: async () => new Map([["t1", { fileState: state.file }]]) }));
vi.mock("@/server/templates/convert-word/list-conversions", () => ({ listConversions: async () => state.made }));
vi.mock("@/server/templates/convert-word/get-conversion", () => ({ getConversion: async () => state.conversion }));
vi.mock("@/server/templates/convert-word/read-older-conversion", () => ({ readOlderConversion: async () => state.older }));
vi.mock("@/server/templates/switch/find-template-switch", () => ({ findTemplateSwitch: async () => ({ kind: state.active ? "back" : "use" }) }));
vi.mock("../../_components/TemplateSwitchDialog", () => ({ TemplateSwitchDialog: () => null }));
vi.mock("./actions/convert-word-template-action", () => ({ convertWordTemplateAction: vi.fn() }));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("notFound");
  },
  useRouter: () => ({ push: vi.fn(), back: vi.fn() }),
  usePathname: () => "/setup/templates/t1/convert",
  useSearchParams: () => new URLSearchParams(),
}));

describe("the page that makes an Oakportal version", () => {
  const show = async () => renderToStaticMarkup(await Page({ params: Promise.resolve({ id: "t1" }) }));
  const report = (words: object, notes: object[] = []) => ({ sourceName: "ZZ Word letter", report: { fields: [{ tag: "a", key: "company.name", list: null, count: 1 }], sections: 0, notes, words: { ran: true, problem: null, cases: 3, same: true, differences: [], ...words } } });
  beforeEach(() => Object.assign(state, { word: true, create: true, file: "ready", made: [], conversion: null, older: null, active: false }));

  it("offers it on a Word template and lists the ones already made", async () => {
    expect(await show()).toContain("Make it");
    state.made = [{ id: "t2", name: "ZZ letter (Oakportal)", isActive: false, madeAt: new Date("2026-12-22T00:00:00Z") }];
    const html = await show();
    expect(html).toContain("Make another");
    expect(html).toContain('href="/setup/templates/t2/convert"');
    expect(html).toContain("Inactive");
  });

  it("says why it cannot be made without a Word file or the permission", async () => {
    state.file = "missing";
    expect(await show()).toContain("been imported yet");
    Object.assign(state, { file: "ready", create: false });
    const html = await show();
    expect(html).toContain("needs permission to create templates");
    expect(html).not.toContain("<button type=\"submit\"");
  });

  it("offers to use the new version, or to go back once it is in use, to people who may change templates", async () => {
    Object.assign(state, { word: false, conversion: report({}) });
    expect(await show()).toContain("Use this one");
    state.active = true;
    expect(await show()).toContain("Go back to the Word template");
    state.create = false;
    expect(await show()).not.toContain("Go back to the Word template");
  });

  it("says when an older converter made it, and where to make a new one; of a later one only that the report may miss something", async () => {
    Object.assign(state, { word: false, active: true, conversion: { ...report({}), converter: 2 }, older: { way: { kind: "word", id: "zz-word" }, edited: true } });
    expect(await show()).toMatch(/The space between paragraphs.*href="\/setup\/templates\/zz-word\/convert"/);
    expect(await show()).not.toContain("may not name every difference");
    state.older = null;
    for (const [converter, says] of [[2, true], [3, true], [CONVERTER_VERSION - 1, true], [CONVERTER_VERSION, false]] as const) {
      state.conversion = { ...report({}), converter };
      const html = await show();
      expect([html.includes("The space between paragraphs"), html.includes("may not name every difference")]).toEqual([false, says]);
    }
  });

  it("puts a difference in the words first, then what was left out, then what changed", async () => {
    state.word = false;
    state.conversion = report({ same: false, differences: [{ when: "Fees is blank", word: "", oakportal: "in full" }] }, [
      { part: "changed", code: "text-case", what: "ZZ changed", place: "Row 1" },
      { part: "missing", code: "picture", what: "ZZ missing", place: "Row 2" },
    ]);
    const html = await show();
    const order = ["The words differ", "Word prints nothing. The new template prints “in full”.", "Fees is blank", "Not carried over", "ZZ missing", "Needs your eye", "ZZ changed", "Carried over"].map((text) => html.indexOf(text));
    expect(order).not.toContain(-1);
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(html).toContain("It is off until someone has checked it.");
  });

  it("says when the words are the same, and when they could not be compared", async () => {
    state.word = false;
    state.conversion = report({});
    expect(await show()).toContain("Both print the same words");
    state.conversion = report({ ran: false, same: false, problem: "ZZ why" });
    const html = await show();
    expect(html).toContain("could not be compared");
    expect(html).toContain("ZZ why");
    expect(html).not.toContain("Both print the same words");
  });

  it("is not there for a template that was not converted", async () => {
    state.word = false;
    await expect(show()).rejects.toThrow("notFound");
  });
});
