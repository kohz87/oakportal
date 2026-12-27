import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { applyLiveRules } from "@/lib/live-doc/apply-live-rules";
import { blankKeys } from "@/lib/live-doc/blank-keys";
import { checkLiveJson } from "@/lib/live-doc/check-live-json";
import { countDeadRefs } from "@/lib/live-doc/count-dead-refs";
import { findLiveChangeProblem } from "@/lib/live-doc/find-live-change-problem";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import type { LivePerson } from "@/lib/live-doc/live-state-schema";
import { maskTypedIds } from "@/lib/live-doc/mask-typed-ids";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import { setField } from "@/lib/live-doc/set-field";
import { toggleSection } from "@/lib/live-doc/toggle-section";
import { renderTemplateBody } from "@/lib/templates/render-template-body";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { makeLiveExample } from "../../../../tests/helpers/make-live-example";
import { addPerson } from "./add-person";
import { arrangePeople } from "./arrange-people";
import { dropListedPerson } from "./drop-listed-person";
import { madeLineWords } from "./made-line-words";
import { peopleOrder } from "./people-order";
import { removePerson } from "./remove-person";
import { toLivePerson } from "./to-live-person";

const LIST = "repeat.directors";
const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const doc = (...content: TiptapNode[]): TiptapNode => ({ type: "doc", content });
const sign = (role: string): TiptapNode => ({ type: "oakSignature", attrs: { role, fields: ["signature", "name", "date"] } });
const section = (id: string, attrs: Partial<SectionAttrs>, ...content: TiptapNode[]): TiptapNode => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, "ZZ " + id, "on"), ...attrs }, content });
const values = (i: number) => ({ "director.name": "ZZ <Tan> " + i, "director.role": i % 2 ? "Nominee Director" : "Director", "director.identificationNumber": "S••••56" + i + "D", "director.isCorporate": i === 2 ? "Yes" : "" });
const directors = (count: number) => Array.from({ length: count }, (_, i) => ({ key: "officer:o" + i, idKey: "officer:o" + i, values: values(i) }));
const DATA = { company: { name: "ZZ Kopi Lane" }, nominee: "No", signer: "ZZ Secretary", "resolution.items": "## One\nZZ first\n\n## Two\nZZ second" };
const plain = (html: string) => html.replace(/<span class="tpl-missing">[^<]*<\/span>/g, "[?]");

const part = fc.record({
  kind: fc.constantFrom("text", "plain", "directors" as const, "directors" as const, "resolutions" as const),
  use: fc.constantFrom("required" as const, "on" as const, "off" as const),
  numbered: fc.boolean(),
  pageBreakBefore: fc.boolean(),
  rule: fc.constantFrom(null, null, { field: "nominee", op: "equals" as const, value: "Yes" }),
  role: fc.constantFrom("Director", "{{director.role}} of {{company.name}}", "{{signer}}", "{{gone}}", ""),
  ref: fc.nat(5),
});
const templates = fc.array(part, { minLength: 1, maxLength: 6 }).map((parts) => doc(...parts.map(({ kind, role, ref, ...attrs }, i) => {
  if (kind === "text") return line("ZZ {{company.name}}");
  const refers: TiptapNode = { type: "paragraph", content: [{ type: "text", text: "See " }, { type: "oakRef", attrs: { sectionId: "s" + (parts[ref] && parts[ref].kind !== "text" ? ref : i) } }] };
  const words = kind === "resolutions" ? "{{resolution.heading}}: {{resolution.wording}}" : "I, {{director.name}} ({{director.identificationNumber}}, {{director.address}}), of {{company.name}}";
  return section("s" + i, { ...attrs, repeat: kind === "plain" ? null : kind }, line(kind === "plain" ? "ZZ {{signer}}" : words), refers, sign(role));
})));
const made = fc.record({ template: templates, count: fc.integer({ min: 0, max: 4 }) }).map(({ template, count }) => {
  const data = { ...DATA, [LIST]: directors(count) };
  return { template, data, count, live: makeLiveExample(template, data) };
});
const stored = (live: LiveDocument) => JSON.parse(JSON.stringify({ contentJson: live.doc, liveState: live.state })) as { contentJson: unknown; liveState: unknown };

describe("people in a live document", () => {
  it("each copy prints as the template prints it, signature places and references too, and is valid as stored", () => {
    fc.assert(fc.property(made, ({ template, data, live }) => {
      if (!live.doc.content?.length) return;
      expect(plain(renderLiveHtml(live))).toBe(plain(renderTemplateBody(template, data, new Map(), "preview")));
      expect(checkLiveJson(stored(live))).toEqual(live);
      expect(applyLiveRules(live).live).toEqual(live);
    }), { numRuns: 300 });
  });

  it("whoever is added, moved, taken out, brought back or switched off, the server accepts it", () => {
    const step = fc.record({ who: fc.nat(5), on: fc.boolean(), to: fc.option(fc.nat(5), { nil: null }), section: fc.option(fc.nat(9), { nil: null }) });
    fc.assert(fc.property(made, fc.array(step, { maxLength: 8 }), ({ live: before }, steps) => {
      if (!before.doc.content?.length) return;
      const fresh: Record<string, LivePerson[]> = { [LIST]: directors(6).map((row) => toLivePerson(row, "company")) };
      let live = before;
      for (const { who, on, to, section: pick } of steps) {
        const order = live.state.sectionOrder;
        const keys = peopleOrder(live.state, LIST);
        const next = to !== null
          ? arrangePeople(live, LIST, keys.filter((_, i) => i !== who).toSpliced(to, 0, ...keys.slice(who, who + 1)))
          : pick !== null
          ? toggleSection(live, order[pick % order.length] ?? "", on, "person")
          : on ? addPerson(live, LIST, fresh[LIST]![who]!) : removePerson(live, LIST, "officer:o" + who);
        if (!next.doc.content?.length) continue;
        live = next;
        const checked = checkLiveJson(stored(live));
        expect(checked).toEqual(live);
        expect(findLiveChangeProblem(before, checked, fresh)).toBeNull();
      }
    }), { numRuns: 300 });
  });

  it("a person the records do not give, or other details than theirs, is refused", () => {
    const live = makeLiveExample(doc(section("a", { repeat: "directors" }, line("{{director.name}}"), sign("Director"))), { [LIST]: directors(1) });
    const forged = toLivePerson({ key: "officer:zz", values: { ...values(1), "director.name": "ZZ Forged" } }, "company");
    const added = addPerson(live, LIST, forged);
    expect(findLiveChangeProblem(live, added, {})).toContain("not possible here");
    expect(findLiveChangeProblem(live, added, { [LIST]: [toLivePerson({ key: "officer:zz", values: values(1) }, "company")] })).toContain("not possible here");
    expect(findLiveChangeProblem(live, added, { [LIST]: [forged] })).toBeNull();
  });

  it("a typed ID number is masked in a person's copy, and stays masked and printable when they are taken out and back", () => {
    const live = makeLiveExample(doc(line("ZZ"), section("a", { repeat: "directors" }, line("ID {{director.identificationNumber}}"))), { [LIST]: directors(2) });
    const person = { list: LIST, key: "officer:o1" };
    const typed = { ...live, state: setField(live.state, { key: "identificationNumber", person }, { value: "T7654321Z", source: "person", sourceNote: null, idKey: null, at: "2026-12-23T05:00:00.000Z", byId: null }) };
    for (const one of [typed, removePerson(typed, LIST, person.key)]) {
      const { live: masked, typedIds } = maskTypedIds(one, {}, () => "a");
      expect(JSON.stringify(masked)).not.toContain("T7654321Z");
      expect(typedIds).toEqual({ "typed:a": "T7654321Z" });
      const back = addPerson(masked, LIST, typed.state.people[LIST]![1]!);
      expect(renderLiveHtml(back, new Map(Object.entries(typedIds)))).toContain("ID T7654321Z");
    }
  });

  it("a blank in what somebody signs as is that person's blank, and a reference follows the first copy", () => {
    const data = { [LIST]: [{ key: "officer:a", values: { "director.name": "ZZ A", "director.role": "" } }] };
    const live = makeLiveExample(doc(section("a", { repeat: "directors", numbered: true }, line("{{director.name}}"), sign("{{director.role}}")), section("b", {}, { type: "paragraph", content: [{ type: "oakRef", attrs: { sectionId: "a" } }] })), data);
    expect(blankKeys(live)).toEqual(["director.role"]);
    expect(countDeadRefs(live)).toBe(0);
    expect(countDeadRefs(removePerson(live, LIST, "officer:a"))).toBe(1);
  });

  it("without any resolution typed, one blank one stands there to be filled", () => {
    const live = makeLiveExample(doc(section("a", { repeat: "resolutions" }, line("{{resolution.heading}}"), line("{{resolution.wording}}"))), {});
    expect(blankKeys(live)).toEqual(["resolution.heading", "resolution.wording"]);
  });
});

describe("a person taken out of a list written line by line", () => {
  const each = doc(line("ZZ start"), line("{{#each officers as officer}}"), line("Director {{officer.name}}"), line("ID {{officer.idNumber}}"), line("{{/each}}"), line("ZZ end"));
  const data = { officers: [{ name: "ZZ Tan", idNumber: "S••••567D" }, { name: "ZZ Lim", idNumber: "S••••568D" }] };
  it("takes their lines along and leaves every other line, and what somebody wrote", () => {
    const live = makeLiveExample(each, data);
    const left = dropListedPerson(live, "officers", "p1", madeLineWords(live));
    expect(renderLiveHtml(left)).toBe("<p>ZZ start</p>\n<p>Director ZZ Lim</p>\n<p>ID S••••568D</p>\n<p>ZZ end</p>");
    expect(left.state.people.officers!.map((one) => one.key)).toEqual(["p2"]);
    expect(checkLiveJson(stored(left))).toEqual(left);
  });
  it("on a line that names somebody else too, only their own values go; an emptied section keeps a line", () => {
    const field = (key: string) => ({ type: "oakField", attrs: { key: "name", person: { list: "officers", key } } });
    const live = makeLiveExample(doc(section("a", {}, ...each.content!.slice(1, -1))), data);
    const both: LiveDocument = { ...live, doc: doc({ ...live.doc.content![0]!, content: [{ type: "paragraph", content: [field("p1"), { type: "text", text: " and " }, field("p2")] }] }) };
    expect(renderLiveHtml(dropListedPerson(both, "officers", "p1", madeLineWords(live)))).toBe("<p> and ZZ Lim</p>");
    const nobody = dropListedPerson(dropListedPerson(live, "officers", "p1", madeLineWords(live)), "officers", "p2", madeLineWords(live));
    expect(nobody.doc.content![0]!.content).toEqual([{ type: "paragraph" }]);
    expect(checkLiveJson(stored(nobody))).toEqual(nobody);
  });
});
