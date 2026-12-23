import { describe, expect, it } from "vitest";
import { PERSON_FIELDS } from "@/lib/templates/repeats/person-fields";
import { SECTION_REPEATS } from "@/lib/templates/sections/oak-node-schemas";
import { wordSample } from "../../../../../tests/helpers/word-sample";
import { convertOakDoc } from "./convert-oak-doc";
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
});
