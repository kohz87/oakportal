import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { ownValue } from "@/lib/own-value";
import { documentYearEnd } from "@/lib/templates/fields/document-year-end";
import { formatFieldValues } from "@/lib/templates/fields/format-field-values";
import { keepFieldSettings } from "@/lib/templates/fields/keep-field-settings";
import { mergeFieldSpecs } from "@/lib/templates/fields/merge-field-specs";
import { readFieldSpecs } from "@/lib/templates/fields/read-field-specs";
import { isCompanyDerivedKey } from "@/lib/templates/is-company-derived-key";
import { clauseLine } from "@/lib/templates/clause-line";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { SectionNode } from "@/lib/templates/sections/sectioned-doc-schema";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { definitionsProblem } from "./definitions-problem";
import type { FieldDefinition } from "./field-definition-schema";
import { incomingClashes } from "./incoming-clashes";
import { itemFields } from "./item-fields";
import { itemSpecs } from "./item-specs";
import { keepDefinitions } from "./keep-definitions";
import { linkedClash } from "./linked-clash";
import { newFieldKey } from "./new-field-key";
import { ownSectionWithFields } from "./own-section-with-fields";
import { readDefinitions } from "./read-definitions";
import { templateFields } from "./template-fields";
import { withDefinitions } from "./with-definitions";
import { withUsualValues } from "./with-usual-values";

const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const section = (id: string, ...content: TiptapNode[]): SectionNode => ({ type: "oakSection", attrs: newSectionAttrs(id, "ZZ " + id, "on"), content });
const doc = (fields: FieldDefinition[], ...content: TiptapNode[]): TiptapNode => ({ type: "doc", ...(fields.length > 0 ? { attrs: { fields } } : {}), content });
const amount: FieldDefinition = { key: "amount", label: "Amount", type: "currency" };
const words = new Map<string, TiptapNode>([
  ["zz_loan", doc([amount, { key: "lender", label: "Lender", type: "text", help: "ZZ as on the record" }], line("ZZ lends {{amount}} by {{lender}}"))],
  ["zz_count", doc([{ ...amount, type: "number" }], line("ZZ {{amount}} pieces"))],
  ["zz_outer", doc([], clauseLine("zz_count"))],
]);
const entry = (list: unknown[], key: string) => list.find((one) => (one as { key?: string }).key === key);

describe("fields made in a text", () => {
  it("never share a key, whatever they are called, and none has the place of what the records fill in", () => {
    fc.assert(
      fc.property(fc.array(fc.record({ label: fc.oneof(fc.string({ maxLength: 120 }), fc.constantFrom("Amount", "amount", "Amount 2", "Company", "Director", "Item", "1", "名前", "today", "constructor", "Constructor?", "__proto__", "toString", "has own property")), each: fc.boolean() }), { maxLength: 25 }), (all) => {
        const taken = new Set<string>();
        for (const { label, each } of all) {
          const key = newFieldKey(label, taken, each);
          expect(taken.has(key)).toBe(false);
          expect(key.startsWith("item.")).toBe(each);
          expect(isCompanyDerivedKey(key)).toBe(false);
          expect(key.replace(/^item\./, "") in {}).toBe(false);
          taken.add(key);
        }
        expect(definitionsProblem(doc([...taken].map((key) => ({ key, label: "ZZ", type: "text" as const }))))).toBeNull();
      }),
    );
  });

  it("two of one key, a choice without anything to choose and a usual answer of another kind are never saved", () => {
    expect(definitionsProblem(doc([amount, { ...amount, label: "ZZ" }]))).toContain("ZZ");
    expect(definitionsProblem(doc([{ key: "zz", label: "ZZ", type: "choice" }]))).not.toBeNull();
    expect(definitionsProblem(doc([{ ...amount, usual: "soon" }]))).not.toBeNull();
    expect(definitionsProblem(doc([{ ...amount, usual: "1,200" }]))).toBeNull();
    expect(definitionsProblem(doc([]))).toBeNull();
  });

  it("are written into the question list as the kind of question every other part reads", () => {
    const field: FieldDefinition = { key: "loan_kind", label: "Kind of loan", type: "choice", options: ["Fixed", { value: "open", label: "Without an end" }], help: "ZZ ask the lender", usual: "Fixed", optional: true };
    const text = doc([field], line("{{loan_kind}} {{zz_old}}"));
    const list = withDefinitions([{ key: "loan_kind", documentYear: true }, { key: "zz_old", valueType: "number" }], text, new Map());
    expect(readFieldSpecs(list, ["loan_kind", "zz_old"])).toEqual([
      { key: "loan_kind", label: "Kind of loan", type: "choice", choices: [{ value: "Fixed", label: "Fixed" }, { value: "open", label: "Without an end" }], source: "set", documentYear: true, help: field.help, usual: "Fixed", optional: true, own: true },
      expect.objectContaining({ key: "zz_old", type: "number", source: "set" }),
    ]);
    // A text without any changes no list.
    expect(withDefinitions(list, doc([], line("ZZ")), new Map())).toEqual(list);
  });

  it("keep what the text says on a save, and leave nothing behind when it says it no more", () => {
    const rebuilt = (text: TiptapNode) => withDefinitions([{ key: "amount" }], text, new Map());
    const first = keepFieldSettings(rebuilt(doc([amount], line("{{amount}}"))), [{ key: "amount", valueType: "text", label: "Old name" }]);
    expect(entry(first, "amount")).toMatchObject({ label: "Amount", valueType: "currency" });
    const renamed = keepFieldSettings(rebuilt(doc([{ ...amount, label: "Sum lent" }], line("{{amount}}"))), first.map((one) => ({ ...(one as object), documentYear: true })));
    expect(entry(renamed, "amount")).toMatchObject({ label: "Sum lent", valueType: "currency", documentYear: true });
    expect(entry(keepFieldSettings(rebuilt(doc([], line("{{amount}}"))), first), "amount")).toEqual({ key: "amount" });
  });

  it("go with a section of the library, which says what they are until the text or its field types say otherwise", () => {
    const text = doc([], section("a", clauseLine("zz_loan")));
    expect(entry(withDefinitions([], text, words), "lender")).toMatchObject({ label: "Lender", help: "ZZ as on the record", valueType: "text" });
    expect(entry(withDefinitions([{ key: "lender", valueType: "person" }], text, words), "lender")).toMatchObject({ valueType: "person" });
    const own = doc([{ key: "lender", label: "Who lends", type: "person" }], ...text.content!);
    expect(entry(withDefinitions([{ key: "lender", valueType: "text" }], own, words), "lender")).toMatchObject({ label: "Who lends", valueType: "person" });
    // What the text says differently from its library stays; the same words twice, and what is named nowhere, go.
    expect(templateFields(own, words, []).map(({ key, library = false }) => [key, library])).toEqual([["lender", true], ["amount", true]]);
    expect(readDefinitions(keepDefinitions(own, words))).toHaveLength(1);
    expect(readDefinitions(keepDefinitions(doc([amount], ...text.content!), words))).toEqual([]);
    expect(keepDefinitions(doc([{ ...amount, key: "gone" }], line("ZZ")), words).attrs).toEqual({});
    expect(keepDefinitions(text, words)).toBe(text);
  });

  it("asked about each person are asked in each list whose section names them, and called so there", () => {
    const each: FieldDefinition = { key: "item.zz_shares", label: "Shares lent", type: "number" };
    const directors = { ...section("a", line("{{item.zz_shares}}")), attrs: { ...newSectionAttrs("a", "ZZ a", "on"), repeat: "directors" as const } };
    const list = withDefinitions([], doc([each], directors, section("b", line("ZZ"))), new Map());
    expect(list).toEqual([expect.objectContaining({ fieldKind: "personField", key: each.key, repeaterTag: "repeat.directors", label: "Shares lent", type: "number" })]);
    expect(itemFields(list)).toEqual({ "item.zz_shares": { label: "Shares lent", type: "number" } });
    expect(itemSpecs(list)).toEqual([expect.objectContaining({ key: each.key, label: "Shares lent", type: "number", source: "set" })]);
  });

  it("are listed with what the text asked before fields could be made in it, and with those of its library", () => {
    const text = doc([amount], section("a", line("{{amount}} {{zz_fee}} {{company.name}}"), clauseLine("zz_loan")));
    expect(templateFields(text, words, [{ key: "zz_fee", label: "ZZ fee", type: "currency", choices: [], source: "stored" }]).map(({ key, label, library = false }) => [key, label, library])).toEqual([["amount", "Amount", false], ["zz_fee", "ZZ fee", false], ["lender", "Lender", true]]);
  });

  it("with one name and another kind are found before they meet, also deep in the library", () => {
    const text = doc([amount], section("a", line("{{amount}}")));
    expect(incomingClashes(text, words, [], ["zz_loan"])).toEqual([]);
    expect(incomingClashes(text, words, [], ["zz_outer"]).map(({ key, here, there }) => [key, here.type, there.type])).toEqual([["amount", "currency", "number"]]);
    expect(incomingClashes(doc([], section("a", line("ZZ"))), words, [], ["zz_loan", "zz_count"])).toHaveLength(1);
    // One that was only typed is asked about too, when the section makes something else of it than its name was taken to say.
    const typed = doc([], section("a", line("{{amount}} {{zz_count_of}}")));
    const guess = (type: "text" | "number") => [{ key: "amount", label: "Amount", type, choices: [], source: "inferred" as const }];
    expect(incomingClashes(typed, words, guess("text"), ["zz_count"]).map(({ here, there }) => [here.type, there.type])).toEqual([["text", "number"]]);
    expect(incomingClashes(typed, words, guess("number"), ["zz_count"])).toEqual([]);
    expect(incomingClashes(typed, new Map([...words, ["zz_plain", doc([], line("{{lender}}"))], ["zz_who", doc([{ key: "lender", label: "Lender", type: "person" }], line("{{lender}}"))]]), [], ["zz_plain", "zz_who"]).map(({ key }) => key)).toEqual(["lender"]);
    expect(linkedClash(doc([], section("a", clauseLine("zz_loan")), section("b", clauseLine("zz_outer"))), words)).toContain("“Amount” as Amount in S$, and as Number");
    expect(linkedClash(doc([amount], section("a", clauseLine("zz_loan")), section("b", clauseLine("zz_outer"))), words)).toBeNull();
  });

  // Once the wording of both is read. That the page reads it before it asks is held by tests/own-fields-browser.test.ts ("asks the first time too").
  it("with one name clash exactly when they ask for different things, whichever of the two texts comes first and wherever it stands", () => {
    const kind = fc.oneof(fc.constantFrom("text", "number", "currency", "date", "boolean", "person").map((type) => ({ type })), fc.constantFrom(["ZZ a", "ZZ b"], ["ZZ a"]).map((options) => ({ type: "choice", options })));
    fc.assert(
      fc.property(kind, kind, fc.boolean(), (one, other, isLinked) => {
        const made = ([first, second]: object[]) => {
          const library = new Map([first, second].map((is, i) => ["zz_" + i, doc([{ key: "bank_name", label: "Bank name", ...is } as FieldDefinition], line("ZZ {{bank_name}}"))]));
          const text = isLinked ? doc([], section("a", clauseLine("zz_0"))) : doc([{ key: "bank_name", label: "Bank name", ...first } as FieldDefinition], section("a", line("{{bank_name}}")));
          return incomingClashes(text, library, [], ["zz_1"]).length;
        };
        const isOther = JSON.stringify(one) !== JSON.stringify(other);
        expect([made([one, other]), made([other, one])]).toEqual(isOther ? [1, 1] : [0, 0]);
      }),
    );
  });

  it("become the section's own when both are asked, and then nothing clashes", () => {
    const text = doc([amount], section("a", line("{{amount}}")));
    const clashes = incomingClashes(text, words, [], ["zz_outer"]);
    const { nodes, fields } = ownSectionWithFields([section("b", clauseLine("zz_outer"))], { clashes, words, others: [amount] });
    expect(fields).toEqual([{ key: "amount_zz_b", label: "Amount (ZZ b)", type: "number" }]);
    expect(JSON.stringify(nodes)).toContain("ZZ {{amount_zz_b}} pieces");
    const both = doc([amount, ...fields], ...text.content!, ...nodes);
    expect(definitionsProblem(both)).toBeNull();
    expect(linkedClash(both, words)).toBeNull();
    expect(ownSectionWithFields([section("c", clauseLine("zz_loan"))], { clashes, words, others: [] }).fields).toEqual([]);
  });

  it("start with their usual answer, until somebody gives one or takes it out for a document", () => {
    const specs = [{ key: "lender", label: "Lender", type: "text" as const, choices: [], source: "set" as const, usual: "ZZ Bank" }];
    expect(withUsualValues({ lender: " " }, specs)).toEqual({ lender: "ZZ Bank" });
    expect(withUsualValues({ lender: "ZZ Me" }, specs)).toEqual({ lender: "ZZ Me" });
    expect(withUsualValues({ lender: "" }, specs, { lender: "" })).toEqual({ lender: "" });
  });

  it("whose key every object has by itself ({{constructor}}, typed by hand) has no answer until somebody gives one", () => {
    const key = fc.constantFrom("constructor", "toString", "valueOf", "hasOwnProperty", "isPrototypeOf", "lender");
    fc.assert(fc.property(key, fc.option(fc.constantFrom("ZZ Bank", " "), { nil: undefined }), fc.option(fc.constantFrom("ZZ Usual"), { nil: undefined }), (name, given, usual) => {
      const spec = { key: name, label: "ZZ", type: "text" as const, choices: [], source: "set" as const, ...(usual ? { usual } : {}) };
      const values: Record<string, string> = given === undefined ? {} : { [name]: given };
      const filled = withUsualValues(values, [spec]);
      expect(ownValue(filled, name)).toBe(given?.trim() ? given : (usual ?? given));
      expect(ownValue(formatFieldValues(filled, [spec]).values, name) || undefined).toBe(ownValue(filled, name)?.trim() || undefined);
      expect(documentYearEnd([{ ...spec, type: "date", documentYear: true }], {})).toBeNull();
      expect(ownValue(values, "other")).toBeUndefined();
    }));
  });

  it("may stay blank only when every template that asks lets them", () => {
    const one = { ...{ key: "a", label: "A", type: "text" as const, choices: [], source: "set" as const }, optional: true as const };
    const { optional: _optional, ...needed } = one;
    void _optional;
    expect(mergeFieldSpecs([[one], [one]])[0]!.optional).toBe(true);
    for (const lists of [[[one], [needed]], [[needed], [one]], [[one], [needed], [one]]]) expect(mergeFieldSpecs(lists)[0]!.optional).toBeUndefined();
  });
});
