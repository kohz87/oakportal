import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { librarySectionNodes } from "@/lib/templates/library/library-section-nodes";
import { turnIntoSections } from "@/lib/templates/own-sections/turn-into-sections";
import { renderTemplateBody } from "@/lib/templates/render-template-body";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { arrangeSections } from "../arrange-sections";
import { decideSections } from "../decide-sections";
import { listSections } from "../list-sections";
import { newSectionAttrs } from "../new-section-attrs";
import type { SectionAttrs } from "../oak-node-schemas";
import { renewSectionIds } from "../renew-section-ids";
import { sectionedDocSchema, type SectionNode } from "../sectioned-doc-schema";
import { groupAttrs } from "./group-attrs";
import { groupParts } from "./group-parts";
import { joinNumberedParts } from "./join-numbered-parts";
import { keepOldSwitches } from "./keep-old-switches";
import { setGroupAttrs } from "./set-group-attrs";

const para = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const section = (id: string, attrs: Partial<SectionAttrs>, ...content: TiptapNode[]): SectionNode => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, "ZZ " + id, "on"), ...attrs }, content });
const doc = (...content: TiptapNode[]): TiptapNode => ({ type: "doc", content });
const rows = (one: TiptapNode) => groupParts(listSections(one), ({ attrs }) => attrs).map((group) => group.map(({ attrs }) => attrs.id));
const words = (node: TiptapNode): string => node.text ?? (node.content ?? []).map(words).join("|");
const people = (item: string, ...names: string[]) => names.map((name) => ({ key: name, values: { [item + ".name"]: name, [item + ".isCorporate"]: name.length % 2 ? "Yes" : "" } }));
const data = { company: { name: "ZZ UX TEST Kopi" }, bank: "Yes", "repeat.directors": people("director", "ZZ Ann", "ZZ Bent"), "repeat.shareholders": people("shareholder", "ZZ Cat") };
const print = (one: TiptapNode) => renderTemplateBody(one, data, new Map(), "preview");

const rule = fc.constantFrom(null, { field: "nominee", op: "truthy" as const }, { field: "bank", op: "equals" as const, value: "Yes" }, { field: "director.isCorporate", op: "truthy" as const });
const block = fc.constantFrom(para("ZZ HEADING"), para("ZZ resolved that the following be appointed:"), para("{{director.name}} be appointed."), para("ZZ words."), para("________ ZZ"), { type: "paragraph" });
const node = fc.record({ use: fc.constantFrom("required" as const, "on" as const, "off" as const), rule, numbered: fc.boolean(), pageBreakBefore: fc.constantFrom(false, false, true), repeat: fc.constantFrom(null, null, "directors" as const, "shareholders" as const), content: fc.array(block, { minLength: 1, maxLength: 3 }), id: fc.constantFrom("s", "resolution_a", "resolution_a-1", "resolution_a-2") });
const docs = fc.array(node, { minLength: 1, maxLength: 7 }).map((all) => doc(...all.map(({ content, id, ...attrs }, at) => section(all.findIndex((one) => one.id === id) === at && id !== "s" ? id : "s" + at, attrs, ...content))));

describe("a numbered section and what stands under its heading", () => {
  const head = section("resolution_a", { title: "APPOINTMENT OF ZZ", numbered: true, numberStop: true }, para("APPOINTMENT OF ZZ"));
  const body = section("resolution_a-1", { title: "ZZ to be appointed", repeat: "contacts" }, para("{{contact.name}} be appointed."));

  it("is one section of the list when an older template is opened", () => {
    expect(rows(turnIntoSections(doc(section("s1", {}, para("ZZ")), head, body), null, new Map()).doc)).toEqual([["s1"], ["resolution_a", "resolution_a-1"]]);
  });

  it("is joined also when it was written by hand, and only when it belongs together", () => {
    const by = (above: Partial<SectionAttrs>, under: Partial<SectionAttrs>, ...text: TiptapNode[]) => rows(joinNumberedParts(doc({ ...head, attrs: { ...head.attrs, id: "h", ...above } }, { ...body, attrs: { ...body.attrs, id: "b", ...under }, content: text.length > 0 ? text : body.content }))).length;
    expect(by({}, {})).toBe(1);
    expect([by({ use: "required" }, {}), by({}, { numbered: true }), by({}, { pageBreakBefore: true }), by({}, { repeat: null }), by({}, { repeat: "resolutions" }), by({ numbered: false }, {}), by({ repeat: "directors" }, {}), by({ rule: { field: "bank", op: "truthy" } }, {}), by({}, {}, { type: "oakSignature", attrs: { role: "ZZ", fields: ["name"] } })]).toEqual(Array(9).fill(2));
    // A heading with its own words under it is a resolution that is complete.
    expect(rows(joinNumberedParts(doc({ ...head, attrs: { ...head.attrs, id: "h" }, content: [para("APPOINTMENT OF ZZ"), para("ZZ is appointed.")] }, { ...body, attrs: { ...body.attrs, id: "b" } })))).toHaveLength(2);
    expect(rows(joinNumberedParts(doc(head, para("ZZ between"), body)))).toHaveLength(2);
  });

  it("joining changes nothing that prints, no word, id or place, is done once, and keeps the shared contract", () => {
    fc.assert(fc.property(docs, (stored) => {
      const made = joinNumberedParts(stored);
      expect(joinNumberedParts(made)).toBe(made);
      expect(print(made)).toBe(print(stored));
      expect(listSections(made).map((one) => [one.attrs.id, one.content])).toEqual(listSections(stored).map((one) => [one.attrs.id, one.content]));
      expect(sectionedDocSchema.safeParse(made).success).toBe(true);
      if (made === stored) return;
      for (const [first, ...parts] of groupParts(listSections(made), ({ attrs }) => attrs)) for (const { attrs } of parts) expect([first.attrs.numbered, first.attrs.repeat, attrs.numbered]).toEqual([true, null, false]);
    }), { numRuns: 500 });
  });

  it("switched off takes all of it, whatever its parts say", () => {
    fc.assert(fc.property(docs, fc.dictionary(fc.constantFrom("resolution_a", "resolution_a-1", "s0", "s1", "s2"), fc.boolean()), fc.dictionary(fc.constantFrom("resolution_a", "resolution_a-1", "s1"), fc.boolean()), fc.constantFrom<Record<string, string>>({}, { nominee: "Yes" }, { bank: "Yes", nominee: "Yes" }), (stored, person, batch, values) => {
      const sections = listSections(joinNumberedParts(stored));
      const on = new Map(decideSections(sections, { person, batch, values }).map((one) => [one.id, one]));
      expect([...on.keys()]).toEqual(sections.map(({ attrs }) => attrs.id));
      for (const [first, ...parts] of groupParts(sections, ({ attrs }) => attrs)) {
        const top = on.get(first.attrs.id)!;
        for (const { attrs } of parts) if (!top.on) expect(on.get(attrs.id)!.on).toBe(false);
        for (const one of [first, ...parts]) expect(on.get(one.attrs.id)!.by === "required").toBe(one.attrs.use === "required");
        if (Object.hasOwn(person, first.attrs.id) && first.attrs.use !== "required") expect(top.on).toBe(person[first.attrs.id]);
      }
    }), { numRuns: 500 });
  });

  it("stays together in any order a draft has kept", () => {
    fc.assert(fc.property(fc.constant(doc(section("s0", {}, para("ZZ")), head, body, section("resolution_a-2", {}, para("ZZ")), section("s3", { numbered: true }, para("ZZ")))), fc.shuffledSubarray(["resolution_a", "resolution_a-1", "resolution_a-2", "s0", "s3"]), (stored, order) => {
      const made = joinNumberedParts(stored);
      const arranged = arrangeSections(made, order, []);
      expect(rows(arranged).flat()).toEqual(listSections(arranged).map(({ attrs }) => attrs.id));
      expect(rows(arranged).map((row) => row.join()).sort()).toEqual(rows(made).map((row) => row.join()).sort());
    }));
  });

  const ticks = fc.dictionary(fc.constantFrom("resolution_a", "resolution_a-1", "resolution_a-2", "s0", "s1", "s2", "s3"), fc.boolean());
  it("an older draft prints what it printed, whichever of the two it switched off and wherever it put them", () => {
    fc.assert(fc.property(docs, ticks, ticks, fc.shuffledSubarray(["resolution_a", "resolution_a-1", "resolution_a-2", "s0", "s1", "s2", "s3", "gone"]), fc.boolean(), (stored, person, batch, some, isAll) => {
      const ids = listSections(stored).map(({ attrs }) => attrs.id);
      const order = isAll ? [...some, ...ids.filter((id) => !some.includes(id))] : [];
      const say = (one: TiptapNode) => renderTemplateBody(order.length > 0 ? arrangeSections(one, order, []) : one, data, new Map(), "preview", { person, batch });
      // Without a joined part decideSections and arrangeSections are the rules from before there were any.
      expect(say(keepOldSwitches(joinNumberedParts(stored), { ...batch, ...person }, order))).toBe(say(stored));
    }), { numRuns: 1500 });
  });

  it("is two rows only while an older draft switches them apart", () => {
    const made = joinNumberedParts(doc(head, body));
    const apart = (one: Record<string, boolean>, order?: string[]) => rows(keepOldSwitches(made, one, order)).length;
    expect([apart({}), apart({ resolution_a: false, "resolution_a-1": false }), apart({ "resolution_a-1": true }), apart({}, ["resolution_a", "resolution_a-1", "s9"])]).toEqual([1, 1, 1, 1]);
    expect([apart({ resolution_a: false }), apart({ "resolution_a-1": false }), apart({ resolution_a: false, "resolution_a-1": true }), apart({}, ["resolution_a", "s9", "resolution_a-1"])]).toEqual([2, 2, 2, 2]);
    // A section switched off before its author let it print for each person stays off, all of it.
    const parted = doc(...setGroupAttrs([section("x", { title: "ZZ HEADING", numbered: true }, { type: "heading", attrs: { level: 3 }, content: [{ type: "text", text: "ZZ HEADING" }] }, para("ZZ words."))], section("x", { title: "ZZ HEADING", numbered: true, repeat: "directors" }).attrs));
    expect(rows(keepOldSwitches(parted, { x: false }))).toEqual([["x", "x-each"]]);
    expect(renderTemplateBody(parted, data, new Map(), "preview", { person: { x: false } })).toBe("");
  });

  it("a copy of a template is as joined as the template", () => {
    let count = 0;
    expect(rows(renewSectionIds(joinNumberedParts(doc(head, body)), () => "n" + ++count).doc)).toEqual([["n1", "n2"]]);
  });

  it("one of the library prints its heading once and its words for each person", () => {
    const settings = { use: "on" as const, numbered: true, numberStop: true, pageBreakBefore: false, repeat: "directors" as const, posts: null };
    const nodes = librarySectionNodes({ name: "zz_app", label: "ZZ Appointment", heading: "ZZ APPOINTMENT", settings }, "s1");
    const html = renderTemplateBody(doc(...nodes), data, new Map([["zz_app", doc(para("{{director.name}} be appointed."))]]), "preview");
    expect(html.match(/ZZ APPOINTMENT/g)).toHaveLength(1);
    expect(html.match(/be appointed\./g)).toHaveLength(2);
    expect(rows(doc(...nodes))).toHaveLength(1);
    expect(librarySectionNodes({ name: "zz_app", label: "ZZ Appointment", heading: "ZZ APPOINTMENT", settings: { ...settings, repeat: null } }, "s1")).toHaveLength(1);
  });

  it("other settings lose no word, are read back as they were set, and printing once again is one text", () => {
    fc.assert(fc.property(docs, fc.record({ use: fc.constantFrom("required" as const, "on" as const, "off" as const), numbered: fc.boolean(), title: fc.constantFrom("ZZ new", "ZZ HEADING"), repeat: fc.constantFrom(null, "directors" as const, "shareholders" as const) }), (stored, changes) => {
      for (const group of groupParts(listSections(joinNumberedParts(stored)), ({ attrs }) => attrs)) {
        const now = { ...groupAttrs(group.map(({ attrs }) => attrs) as [SectionAttrs, ...SectionAttrs[]]), ...changes, rule: null };
        const next = setGroupAttrs(group, now);
        expect(next.map(words).join("|")).toBe(group.map(words).join("|"));
        expect(next[0]!.attrs.id).toBe(group[0].attrs.id);
        expect(sectionedDocSchema.safeParse(doc(...next)).success).toBe(true);
        expect(rows(doc(...next))).toHaveLength(1);
        const read = groupAttrs(next.map(({ attrs }) => attrs) as [SectionAttrs, ...SectionAttrs[]]);
        expect([read.use, read.numbered, read.title, read.repeat]).toEqual([now.use, now.numbered, now.title, now.repeat]);
        if (now.repeat === null && group.every(({ attrs }) => attrs.rule === null)) expect(next).toHaveLength(1);
      }
    }), { numRuns: 500 });
  });
});
