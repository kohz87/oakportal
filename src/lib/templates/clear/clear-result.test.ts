import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { binMoveStops } from "./bin-move-stops";
import { clearResult } from "./clear-result";
import type { ClearFacts, ClearSection, ClearTemplate } from "./clear-types";

const template = (id: string, more: Partial<ClearTemplate> = {}): ClearTemplate => ({ id, name: "ZZ " + id, category: "LETTER", isActive: true, word: false, prints: [], lock: null, suggested: false, ...more });
const section = (id: string, more: Partial<ClearSection> = {}): ClearSection => ({ id, name: "ZZ " + id, category: "OTHER", prints: [], lock: null, scopeOf: [], ...more });
const facts = (more: Partial<ClearFacts>): ClearFacts => ({ templates: [], sections: [], presets: [], drafts: [], automations: [], runs: [], ...more });
const ids = (list: readonly { id: string }[]) => list.map((one) => one.id);

describe("clearResult", () => {
  it("keeps what is locked, what is ticked and every section they print, and says why", () => {
    const all = facts({
      templates: [template("msa", { lock: "Holds a service agreement", prints: ["intro"] }), template("letter", { prints: ["foot"] }), template("old", { prints: ["foot", "gone"] })],
      sections: [section("intro"), section("foot", { prints: ["deep"] }), section("deep"), section("gone"), section("scope", { lock: "Scope of ZZ Tax" })],
      presets: [{ id: "p1", name: "ZZ pack", templateIds: ["old", "msa"] }, { id: "p2", name: "ZZ other", templateIds: ["msa"] }],
      drafts: [["old"], ["msa"], ["letter", "old"]],
      automations: [{ id: "a", name: "ZZ auto", on: true, templateId: "old" }],
      runs: ["old", "msa"],
    });
    const none = clearResult(all, { templateIds: [], sectionIds: [] });
    expect(ids(none.templates.go)).toEqual(["letter", "old"]);
    expect(ids(none.sections.go)).toEqual(["foot", "deep", "gone"]);
    expect([ids(none.presets), none.drafts, ids(none.automations), none.runs]).toEqual([["p1"], 2, ["a"], 1]);

    const some = clearResult(all, { templateIds: ["letter"], sectionIds: [] });
    expect(ids(some.sections.go)).toEqual(["gone"]);
    expect(some.because).toEqual({ scope: "Scope of ZZ Tax", intro: "Printed by ZZ msa", foot: "Printed by ZZ letter", deep: "Inside ZZ foot" });
    expect(some.drafts).toBe(2);
  });

  it("never lets anything locked go, or a section that something staying prints", () => {
    const at = fc.integer({ min: 0, max: 7 });
    const lock = fc.option(fc.constant("Locked"), { freq: 4 });
    const templates = fc.array(fc.record({ prints: fc.array(at), lock }), { maxLength: 8 }).map((list) => list.map((one, i) => template("t" + i, { ...one, prints: one.prints.map((n) => "s" + n) })));
    const sections = fc.array(lock, { minLength: 8, maxLength: 8 }).map((list) => list.map((one, i) => section("s" + i, { lock: one })));
    fc.assert(
      fc.property(templates, sections, fc.array(at), fc.array(at), (t, s, keptTemplates, keptSections) => {
        const keep = { templateIds: keptTemplates.map((n) => "t" + n), sectionIds: keptSections.map((n) => "s" + n) };
        const { templates: ts, sections: ss } = clearResult(facts({ templates: t, sections: s }), keep);
        expect([...ts.go, ...ss.go].every((one) => one.lock === null && !keep.templateIds.includes(one.id) && !keep.sectionIds.includes(one.id))).toBe(true);
        expect(ts.go.length + ts.stay.length).toBe(t.length);
        expect(ss.go.length + ss.stay.length).toBe(s.length);
        expect(ts.stay.flatMap((one) => one.prints).some((id) => ss.go.some((one) => one.id === id))).toBe(false);
      }),
    );
  });
});

describe("binMoveStops", () => {
  const all = facts({
    templates: [template("letter", { prints: ["foot"] }), template("old", { prints: ["foot"] })],
    sections: [section("foot"), section("scope", { lock: "Scope of ZZ Tax", scopeOf: ["ZZ Tax"] }), section("outer", { prints: ["inner"] }), section("inner")],
    automations: [{ id: "a", name: "ZZ auto", on: true, templateId: "old" }, { id: "b", name: "ZZ paused", on: false, templateId: "letter" }],
  });
  it("names the automation that is on, and leaves one that is paused", () => {
    expect(binMoveStops(all, { templateIds: ["old"], sectionIds: [] })).toEqual([{ text: "ZZ auto is on and uses ZZ old. Pause it or choose another template there first.", links: [{ label: "ZZ auto", href: "/automations/a" }] }]);
    expect(binMoveStops(all, { templateIds: ["letter"], sectionIds: [] })).toEqual([]);
  });
  it("does not name an automation to somebody who may not see them", () => {
    const hidden = { ...all, automations: [{ id: "a", name: null, on: true, templateId: "old" }] };
    expect(binMoveStops(hidden, { templateIds: ["old"], sectionIds: [] })).toEqual([{ text: "An automation is on and uses ZZ old. Pause it or choose another template there first.", links: [] }]);
  });
  it("lets a section go with every template that prints it, and not before", () => {
    expect(binMoveStops({ ...all, automations: [] }, { templateIds: ["old", "letter"], sectionIds: ["foot"] })).toEqual([]);
    expect(binMoveStops(all, { templateIds: [], sectionIds: ["foot"] })[0]!.text).toBe("ZZ foot is used in ZZ letter and ZZ old. Take it out of those templates first.");
    expect(binMoveStops(all, { templateIds: [], sectionIds: ["scope", "inner"] }).map((one) => one.text)).toEqual(["ZZ scope is the scope of work of ZZ Tax. Choose another scope there first.", "ZZ inner is inside ZZ outer. Take it out there first."]);
  });
});
