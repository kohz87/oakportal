import { describe, expect, it } from "vitest";
import type { DocumentTemplateVersion } from "@/generated/prisma/client";
import { OAK_SECTION, type SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { templateChanges } from "./template-changes";

const section = (id: string, title: string, more: Partial<SectionAttrs> = {}) => ({
  type: OAK_SECTION, attrs: { id, title, use: "on", rule: null, numbered: false, pageBreakBefore: false, repeat: null, ...more }, content: [{ type: "paragraph" }],
});
const version = (more: object = {}) =>
  ({ name: "ZZ Notice", description: null, category: "NOTICE", compositionType: "STANDARD", pageSize: "A4", content: "", contentJson: { type: "doc", content: [] }, placeholders: [], sharePointRelativeFolderPath: null, resolutionPreset: null, ...more }) as unknown as DocumentTemplateVersion;
const changes = (before: object, after: object) => templateChanges(version(before), version(after)).map((change) => [change.label, change.before, change.after]);
const doc = (...content: object[]) => ({ contentJson: { type: "doc", content } });

describe("templateChanges", () => {
  it("says nothing when nothing differs", () => {
    const same = { ...doc(section("a", "Opening")), placeholders: [{ key: "x.y" }], resolutionPreset: { subject: "s", sections: [] } };
    expect(changes(same, structuredClone(same))).toEqual([]);
  });

  it("shows details in words, not codes", () => {
    expect(changes({}, { name: "ZZ Letter", category: "LETTER", pageSize: "LETTER", description: "", resolutionPreset: { sections: [] } })).toEqual([
      ["Name", "ZZ Notice", "ZZ Letter"], ["Category", "Notice", "Letter"], ["Page size", "A4", "Letter"], ["Resolutions in this template", null, "Set"],
    ]);
  });

  it("shows sections added, removed, renamed, moved, and with another rule", () => {
    const rule = { field: "nominee.director", op: "equals", value: "Yes" } as const;
    expect(changes(doc(section("a", "Opening"), section("b", "Bank"), section("c", "Close")), doc(section("b", "Bank account"), section("a", "Opening", { use: "off", rule }), section("d", "Filing", { numbered: true })))).toEqual([
      ["Section “Bank account”, name", "Bank", "Bank account"],
      ["Section “Opening”", "On at the start", "Off at the start · on when Nominee director is Yes"],
      ["Section “Filing”", null, "On at the start · numbered"],
      ["Section “Close”", "On at the start", null],
      ["Order of sections", "Opening, Bank", "Bank account, Opening"],
    ]);
  });

  // Regression: a rule was told by the first name of its field for ever.
  it("calls a field of a rule by the name it has now, and a new name alone is no change of the section", () => {
    const named = (label: string, value: string) => ({ contentJson: { type: "doc", attrs: { fields: [{ key: "zz_sum", label, type: "text" }] }, content: [section("a", "Loan", { rule: { field: "zz_sum", op: "equals", value } })] } });
    const about = (before: object, after: object) => changes(before, after).filter(([label]) => label!.startsWith("Section"));
    expect(about(named("Sum", "Yes"), named("Money lent", "Yes"))).toEqual([]);
    expect(JSON.stringify(about(named("Sum", "Yes"), named("Money lent", "No")))).toMatch(/when Money lent is.*when Money lent is/);
  });

  it("says what the editor says about a section, and shows no stored code", () => {
    const of = (more: Partial<SectionAttrs>) => changes(doc(), doc(section("a", "ZZ", more)))[0]![2];
    expect(of({ use: "off", rule: { field: "custom.nominee", op: "truthy" } })).toBe("Off at the start · on when Nominee is filled in, and not No");
    expect(of({ use: "off", rule: { field: "company.entityType", op: "notEquals", value: "PRIVATE_LIMITED" } })).toBe("Off at the start · on when Entity type is not Private limited");
    expect(of({ use: "required", pageBreakBefore: true, repeat: "contacts" })).toBe("Always on · for each contact picked · starts a new page");
    // The same rule, saved before codes were compared: nothing changed.
    const rule = (value: string) => ({ rule: { field: "company.entityType", op: "equals" as const, value } });
    expect(changes(doc(section("a", "ZZ", rule("Private limited"))), doc(section("a", "ZZ", rule("PRIVATE_LIMITED"))))).toEqual([]);
  });

  it("shows questions added, removed and retyped, not values from the company record", () => {
    expect(changes({ placeholders: [{ key: "meeting.date" }, { key: "custom.venue" }] }, { placeholders: [{ key: "meeting.date" }, { key: "company.name" }, { key: "custom.venue", valueType: "choice", options: ["Hall", "Room"] }, { key: "constructor" }] })).toEqual([
      ["Question “Venue”", "Text", "Choice: Hall, Room"], ["Question “Constructor”", null, "Text"],
    ]);
  });

  it("shows another Word file, also when it has the same name", () => {
    const word = (sha: string, fileName: string) => ({ contentJson: { oakDoc: { storageKey: "zz", sha256: sha.repeat(64), fileName, fieldTags: ["a"] } } });
    expect(changes(word("a", "One.docx"), word("b", "Two.docx"))).toEqual([["Word file", "One.docx, 1 field", "Two.docx, 1 field"]]);
    expect(changes(word("a", "One.docx"), word("b", "One.docx"))).toEqual([["Word file", "One.docx, 1 field", "One.docx, 1 field (a different file)"]]);
  });
});
