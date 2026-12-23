import { describe, expect, it } from "vitest";
import { PERSON_FIELDS } from "@/lib/templates/repeats/person-fields";
import { SECTION_REPEATS } from "@/lib/templates/sections/oak-node-schemas";
import { wordSample } from "../../../../../tests/helpers/word-sample";
import { printCases } from "../../../../../scripts/migration/convert-word/print-cases";
import { REPEAT_ITEM_NAMES } from "@/lib/templates/sections/repeat-item-names";
import { convertOakDoc } from "./convert-oak-doc";
import { isBlankedPersonField } from "./is-blanked-person-field";
import { isUnknownPersonField } from "./is-unknown-person-field";
import { nearestPersonField } from "./nearest-person-field";

const W = wordSample();
const convert = async (field: string) => convertOakDoc(await W.file(W.text("ZZ start") + W.repeat("repeat.shareholders", W.p(W.field("shareholder.name") + W.run(" pays ") + W.field(field)))), () => "s1");

describe("a detail of a listed person that Oakportal has not", () => {
  it("is told from those it has, and from a question answered for each person", () => {
    for (const kind of SECTION_REPEATS) for (const { key } of PERSON_FIELDS[kind]) expect([key, isUnknownPersonField(kind, key)]).toEqual([key, false]);
    expect(isUnknownPersonField("shareholders", "shareholder.zzNothing")).toBe(true);
    expect(isUnknownPersonField("shareholders", "item.zzNothing")).toBe(false);
    expect(isUnknownPersonField("shareholders", "company.zzNothing")).toBe(false);
  });

  it("is named with the nearest one Oakportal has, when there is one", () => {
    const own = PERSON_FIELDS.shareholders.find(({ key }) => key !== "shareholder.name")!;
    expect(nearestPersonField("shareholders", own.key)).toEqual(own);
    expect(nearestPersonField("shareholders", "shareholder.qqqq")).toBeNull();
  });

  it("is left out, as Word prints nothing for it, and the report says which list it stands in", async () => {
    const { doc, notes } = await convert("shareholder.zzNothing");
    expect(JSON.stringify(doc)).not.toContain("zzNothing");
    expect(notes).toMatchObject([{ part: "changed", code: "person-field-unknown", detail: "shareholders" }]);
    expect(notes[0]!.what).not.toContain("zzNothing");
  });

  // Review of round 6, fault 2: Word leaves these standing and says they are missing.
  it.each([["repeat.signers", "signer"], ["repeat.authorisedRepresentatives", "authorisedRepresentative"]])("stays where it is and is missing in the list %s, which Word does not blank", async (list, head) => {
    const tag = head + ".zzNothing";
    const bytes = await W.file(W.text("ZZ start") + W.repeat(list, W.p(W.field(head + ".name") + W.run(" pays ") + W.field(tag))));
    const made = await convertOakDoc(bytes, () => "s1");
    expect(JSON.stringify(made.doc)).toContain("{{" + tag + "}}");
    expect(made.notes).toMatchObject([{ part: "missing", code: "person-field-open", tag }]);
    const { cases } = await printCases(bytes, made);
    expect(cases.length).toBeGreaterThan(1);
    for (const { fill, answers } of cases) for (const person of fill.items[list]!) expect([answers, person.values[tag] || null]).not.toEqual([answers, null]);
  });

  it("is blanked only in the four lists Word blanks", () => {
    const blanked = SECTION_REPEATS.filter((kind) => REPEAT_ITEM_NAMES[kind].some((head) => isBlankedPersonField(kind, head + ".zzNothing")));
    expect([...blanked].sort()).toEqual(["contacts", "directors", "officers", "shareholders"]);
    for (const kind of blanked) for (const { key } of PERSON_FIELDS[kind]) expect([key, isBlankedPersonField(kind, key)]).toEqual([key, false]);
  });
});
