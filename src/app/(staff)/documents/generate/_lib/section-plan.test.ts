import { describe, expect, it } from "vitest";
import type { CompanyQuestion } from "@/lib/templates/company-answers/company-answer-types";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { batchAsks } from "./batch-asks";
import { companyDifference } from "./company-difference";
import { ruleValuesInput } from "./rule-values-input";
import { sectionPlan } from "./section-plan";
import { setSectionTick } from "./set-section-tick";
import { validSectionTicks } from "./valid-section-ticks";
import { wizardStateFromDraft } from "./wizard-draft-state";
import type { WizardTemplate } from "./wizard-types";

const NONE = { batch: {}, companies: {} };
const attrs = (id: string, use: SectionAttrs["use"], rule: SectionAttrs["rule"] = null) => ({ attrs: { ...newSectionAttrs(id, "ZZ " + id, use), rule } });
const spec = (key: string, label = key): FieldSpec => ({ key, label, type: "text", choices: [], source: "inferred" });
const fieldUse = (key: string, sections: string[], decides: string[] = [], always = false) => ({ key, sections, always, decides });
// "fees" is on by default; "nominee" follows a typed answer; "exempt" follows the company's record.
const template: WizardTemplate = {
  id: "t1", name: "ZZ UX TEST", category: "RESOLUTION", wordTemplate: false, wordFileMissing: false, version: 3, fieldSpecs: [],
  placeholderKeys: ["bank", "fee", "has_nominee", "nominee_name", "year_end"],
  uses: [fieldUse("bank", [], [], true), fieldUse("fee", ["fees"]), fieldUse("has_nominee", [], ["nominee"]), fieldUse("nominee_name", ["nominee"]), fieldUse("company.type", [], ["exempt"]), fieldUse("year_end", ["intro"])],
  sections: [attrs("intro", "required"), attrs("fees", "on"), attrs("nominee", "off", { field: "has_nominee", op: "equals", value: "Yes" }), attrs("exempt", "off", { field: "company.type", op: "equals", value: "Exempt" })],
};
const companies = [{ id: "a", name: "ZZ A", uen: "1" }, { id: "b", name: "ZZ B", uen: "2" }];
const specs = ["bank", "fee", "has_nominee", "nominee_name", "year_end"].map((key) => spec(key));
const plan = (ticks = NONE as Parameters<typeof sectionPlan>[0]["ticks"], shared: Record<string, string> = {}, loaded = {}) => sectionPlan({ templates: [template], companyIds: ["a", "b"], ticks, shared: { has_nominee: "", ...shared }, loaded });
const on = (list: ReturnType<typeof plan>) => list.map(({ decisions }) => decisions.filter((one) => one.on).map((one) => one.id).join());

describe("the wizard's sections", () => {
  it("a company's tick beats the batch's, which beats the rule; typing an answer changes the sections at once", () => {
    expect(on(plan())).toEqual(["intro,fees", "intro,fees"]);
    expect(on(plan(NONE, { has_nominee: "Yes" }))).toEqual(["intro,fees,nominee", "intro,fees,nominee"]);
    const batch = { batch: { t1: { nominee: false, fees: false } }, companies: { b: { t1: { nominee: true } } } };
    expect(on(plan(batch, { has_nominee: "Yes" }))).toEqual(["intro", "intro,nominee"]);
    expect(on(plan(NONE, {}, { a: { t1: { "company.type": "Exempt" } } }))).toEqual(["intro,fees,exempt", "intro,fees"]);
    // What the page holds wins over an older answer the server read.
    expect(on(plan(NONE, {}, { a: { t1: { has_nominee: "Yes" } } }))[0]).toBe("intro,fees");
  });

  it("asks only for what a document uses, and says who needs it", () => {
    const ticks = { batch: { t1: { fees: false } }, companies: { b: { t1: { fees: true } } } };
    const asks = batchAsks(plan(ticks), specs, [], companies);
    expect(asks.specs.map(({ key }) => key)).toEqual(["bank", "fee", "has_nominee", "year_end"]);
    expect(asks.hints).toEqual({ fee: "Only for ZZ B", has_nominee: "Decides a section" });
    expect(asks.notAsked).toEqual(["nominee_name"]);
    expect(asks.printed.has("has_nominee")).toBe(false);
    expect(batchAsks([], specs, [], []).specs).toEqual(specs);
  });

  it("asks a company for a person only when its own sections need one, with only those details", () => {
    const person: CompanyQuestion = { key: "nominee_name", label: "Nominee", type: "person", groups: [], peopleOnly: false, details: [spec("nominee.address")] };
    const asks = batchAsks(plan({ batch: {}, companies: { a: { t1: { nominee: true } } } }), [], [person], companies);
    expect(asks.ofCompany("a").questions).toEqual([{ ...person, details: [] }]);
    expect(asks.ofCompany("b").questions).toEqual([]);
  });

  it("asks the server only when a rule reads a record or a company's own answer, and sends nothing else", () => {
    const base = { templates: [template], companyIds: ["a"], specs, questions: [], shared: { bank: "ZZ", fee: "1", year_end: "2026-12-31" }, answers: { a: { other: { text: "ZZ" } } } };
    expect(ruleValuesInput(base)).toEqual({ templateIds: ["t1"], companyIds: ["a"], masterValues: { year_end: "2026-12-31" }, companyAnswers: {}, templateVersions: { t1: 3 } });
    expect(ruleValuesInput({ ...base, templates: [{ ...template, sections: template.sections!.slice(0, 3) }] })).toBeNull();
  });

  it("sets and clears a tick without leaving empty lists behind", () => {
    const at = { templateId: "t1", sectionId: "fees", companyId: "a" };
    const ticked = setSectionTick(NONE, at, false);
    expect(ticked).toEqual({ batch: {}, companies: { a: { t1: { fees: false } } } });
    expect(setSectionTick(ticked, at, null)).toEqual(NONE);
    expect(setSectionTick(setSectionTick(NONE, { templateId: "t1", sectionId: "fees" }, true), { templateId: "t1", sectionId: "fees" }, null)).toEqual(NONE);
  });

  it("says only what is different for a company", () => {
    const [a, b] = plan({ batch: { t1: { fees: false } }, companies: { b: { t1: { fees: true } } } }, { has_nominee: "Yes" });
    expect(companyDifference(template.sections!, a!.decisions)).toBe("With ZZ nominee (rule).");
    expect(companyDifference(template.sections!, b!.decisions)).toBe("With ZZ fees. With ZZ nominee (rule).");
    expect(companyDifference(template.sections!, plan()[0]!.decisions)).toBe("Same as the batch.");
  });

  it("a reopened draft has its ticks again, less those that mean nothing any more", () => {
    const saved = { step: 3, templateIds: ["t1"], companyIds: ["a", "gone"], category: "All", query: "", masterValues: {} };
    const sectionTicks = { batch: { t1: { fees: false, intro: false, removed: true }, t9: { x: true } }, companies: { a: { t1: { nominee: true } }, gone: { t1: { fees: true } }, b: { t1: { fees: true } } } };
    expect(wizardStateFromDraft({ ...saved, sectionTicks }, [template], companies).sectionTicks).toEqual({ batch: { t1: { fees: false } }, companies: { a: { t1: { nominee: true } } } });
    expect(wizardStateFromDraft(saved, [template], companies).sectionTicks).toEqual(NONE);
    expect(validSectionTicks(JSON.parse('{"batch":{"__proto__":{"fees":true}},"companies":{}}'), [template], ["a"])).toEqual(NONE);
  });
});
