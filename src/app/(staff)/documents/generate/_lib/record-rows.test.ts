import { describe, expect, it } from "vitest";
import type { Party } from "@/lib/templates/party/party-types";
import type { PersonQuestionSection } from "@/server/generation/person-answers/person-question-types";
import { differsFromRecord } from "./differs-from-record";
import { recordChanges } from "./record-changes";
import { recordLists } from "./record-lists";
import { recordRows } from "./record-rows";
import { sendableRecordKeys } from "./sendable-record-keys";
import type { DocumentPlan } from "./section-plan";
import { setRecordChange } from "./set-record-change";

const ADDRESS = "company.registeredAddress";
const row = (value: string | null, typed?: string, key = ADDRESS) => recordRows([{ key, value }], typed === undefined ? {} : { [key]: { text: typed } })[0]!;

describe("the rows of the record card", () => {
  it("tells a value, a blank, a change and a box that changes nothing apart", () => {
    expect(row("1 ZZ Road")).toMatchObject({ value: "1 ZZ Road", typed: null, changed: null, type: "textarea", start: "1 ZZ Road" });
    expect(row(null)).toMatchObject({ value: null, note: null, changed: null });
    expect(row("1 ZZ Road", "2 ZZ Quay")).toMatchObject({ value: "1 ZZ Road", changed: "2 ZZ Quay" });
    // Regression: a box just opened with the record's own value in it counted as changed.
    expect(row("1 ZZ Road", "1 ZZ Road")).toMatchObject({ typed: "1 ZZ Road", changed: null });
    expect(row("1 ZZ Road", " ").changed).toBeNull();
    expect(row("5 Jan 2018", "someday", "company.incorporationDate").changed).toBeNull();
    expect(row("5 Jan 2018", undefined, "company.incorporationDate").start).toBe("2018-01-05");
    expect(row("5 Jan 2018", "2020-02-29", "company.incorporationDate").changed).toBe("29 Feb 2020");
  });

  it("offers no change for a UEN, money, a contact or a list of people", () => {
    for (const key of ["company.uen", "company.paidUpCapital", "contact.name", "officers"]) expect(row("ZZ", "ZZ 2", key)).toMatchObject({ type: null, typed: null, changed: null });
  });

  it("says the address in another field is still the record's once one of them is changed", () => {
    const rows = recordRows([{ key: ADDRESS, value: "1 ZZ Road" }, { key: "company.address.street", value: "ZZ Road" }], { [ADDRESS]: { text: "2 ZZ Quay" } });
    expect(rows.map(({ note }) => note)).toEqual([null, "Still the record's: change it too if it moved"]);
  });

  it("says that an auditor's address and a first year end stay the record's when what they go with is changed", () => {
    const [name, address, first] = ["company.auditorName", "company.auditorAddress", "company.firstFinancialYearEnd"];
    const notes = (own: Record<string, string>) => {
      const record = [{ key: "company.incorporationDate", value: "5 Jan 2018" }, { key: "company.financialYearEnd", value: "31 Dec" }, { key: first!, value: "31 Dec 2018" }, { key: name!, value: "ZZ Audit" }, { key: address!, value: "1 ZZ Road" }];
      return Object.fromEntries(recordRows(record, Object.fromEntries(Object.entries(own).map(([key, text]) => [key, { text }]))).flatMap(({ key, note }) => (note ? [[key, note]] : [])));
    };
    expect(notes({})).toEqual({});
    expect(notes({ [name!]: "ZZ New" })).toEqual({ [address!]: expect.stringContaining("Still the record's") });
    for (const [key, text] of [["company.incorporationDate", "2020-02-29"], ["company.financialYearEnd", "30 Jun"]]) expect(notes({ [key!]: text! })).toEqual({ [first!]: expect.stringContaining("Still worked out from the record") });
    expect(notes({ [name!]: "ZZ New", [address!]: "2 ZZ Quay" })).toEqual({});
  });

  it("keeps a row for a changed field that no document prints any more, in its place, and says what it still does", () => {
    const [name, address] = [{ key: "company.name", value: "ZZ Kopi" }, { key: ADDRESS, value: "1 ZZ Road" }];
    const own = { "company.auditorName": { text: "ZZ New" }, [ADDRESS]: { text: "2 ZZ Quay" }, bank: { text: "ZZ" } };
    const rows = recordRows([name, address], own, { read: true, sent: {} });
    expect(rows.map(({ id, typed, changed, unused }) => [id, typed, changed, unused])).toEqual([["company.name", null, null, null], [ADDRESS, "2 ZZ Quay", "2 ZZ Quay", null], ["company.auditorName", "ZZ New", null, "none"]]);
    expect(recordRows([name, address], own, { read: true, sent: own }).at(-1)!.unused).toBe("section");
    // Not read yet: nothing is known, so nothing is said.
    expect(recordRows([], own).map(({ changed, unused }) => [changed, unused])).toEqual([["2 ZZ Quay", null], ["ZZ New", null]]);
  });

  it("does not count an empty list, or a blank that leaves its text out, as something to add", () => {
    expect(recordRows([{ key: "officers", value: null, names: [] }])[0]).toMatchObject({ value: null, note: "Nobody on record, so nothing is listed" });
    expect(recordRows([{ key: "company.auditorName", value: null, leftOut: true }])[0]!.note).toBe("Not on record, so the text about it is left out");
  });

  it("counts opening a box as nothing, and only text that is not the record's as a change", () => {
    const [date] = recordRows([{ key: "company.incorporationDate", value: "05/01/2018", plain: "5 Jan 2018", styles: [{ textCase: null, dateFormat: "dd/MM/yyyy" }] }]);
    expect(date!.start).toBe("2018-01-05");
    for (const [text, differs] of [["2018-01-05", false], ["", false], ["2018-01-06", true], ["someday", true]] as const) expect(differsFromRecord(date!, text), text).toBe(differs);
    // A Word template prints nothing for this date, so the record's own date typed in is a change there.
    const [gap] = recordRows([{ key: "company.lastAgmDate", value: null, plain: "30 Jun 2025", wordGap: true }]);
    expect(gap).toMatchObject({ start: "", note: "On record as 30 Jun 2025, but Word templates can't fill it in" });
    expect(differsFromRecord(gap!, "2025-06-30")).toBe(true);
  });

  it("opens one box for a field its templates print differently", () => {
    const record = [{ key: "company.auditorName", value: null, templates: ["ZZ A"] }, { key: "company.auditorName", value: "ZZ Audit", templates: ["ZZ B"] }];
    expect(recordRows(record)).toHaveLength(2);
    expect(recordRows(record, { "company.auditorName": { text: "ZZ New" } }).map(({ value, changed }) => [value, changed])).toEqual([["ZZ Audit", "ZZ New"]]);
  });
});

describe("the changes that are sent", () => {
  const companies = [{ id: "a", name: "ZZ A", uen: "1" }, { id: "b", name: "ZZ B", uen: "2" }];

  it("are only sound ones, of the chosen companies, in fields their documents print", () => {
    const answers = { a: { [ADDRESS]: { text: "2 ZZ Quay" }, "company.auditorName": { text: "ZZ" }, "company.incorporationDate": { text: "someday" }, bank: { text: "ZZ" } }, b: { [ADDRESS]: { text: " " } }, gone: { [ADDRESS]: { text: "ZZ" } } };
    const { payload, problems } = recordChanges(answers, companies, () => new Set([ADDRESS, "company.incorporationDate", "bank"]));
    expect(payload).toEqual({ a: { [ADDRESS]: { text: "2 ZZ Quay" } } });
    expect(problems).toEqual([expect.objectContaining({ companyId: "a", key: "company.incorporationDate", message: "Enter a date like 1 Dec 2026." })]);
  });

  it("are, in a Word template, only of the fields the server found in its file, once it has said so", () => {
    const word = { companyId: "a", template: { id: "w", placeholderKeys: [], recordKeys: ["company.name", "company.auditorName"] }, decisions: [], printed: [], asked: [] } as unknown as DocumentPlan;
    const oakportal = { companyId: "a", template: { id: "o", version: 1, placeholderKeys: [ADDRESS, "company.uen"], recordKeys: undefined }, decisions: [], printed: [ADDRESS], asked: [ADDRESS] } as unknown as DocumentPlan;
    const record = [{ key: "company.name", value: "ZZ" }];
    expect([...sendableRecordKeys([word], "a", undefined)]).toEqual(["company.name", "company.auditorName"]);
    expect([...sendableRecordKeys([word], "a", record)]).toEqual(["company.name"]);
    expect([...sendableRecordKeys([oakportal], "a", [])]).toEqual([ADDRESS]);
    expect([...sendableRecordKeys([word, oakportal], "b", record)]).toEqual([]);
  });

  it("are kept by company, and dropped with Use the record's", () => {
    const one = setRecordChange({ b: { bank: { text: "ZZ" } } }, { companyId: "a", key: ADDRESS }, "2 ZZ Quay");
    expect(one).toEqual({ a: { [ADDRESS]: { text: "2 ZZ Quay" } }, b: { bank: { text: "ZZ" } } });
    expect(setRecordChange(one, { companyId: "a", key: ADDRESS }, null).a ?? {}).toEqual({});
  });
});

describe("the lists of people on the card", () => {
  const party = (key: string, name: string) => ({ key, name }) as Party;
  const [tan, lim] = [party("officer:1", "ZZ Tan"), party("officer:2", "ZZ Lim")];
  const section = (rule: object) => [{ section: "repeat.directors", label: "Directors", rule: { single: false, sources: ["officers"], defaultAll: true, ...rule }, companies: [{ companyId: "a", officers: [tan, lim], shareholders: [] }] }] as unknown as PersonQuestionSection[];

  it("names who is picked, and says so when it is not everyone the record gives", () => {
    expect(recordLists(section({}), () => [tan, lim])).toEqual([{ companyId: "a", tag: "repeat.directors", label: "Directors", names: ["ZZ Tan", "ZZ Lim"], changed: false }]);
    expect(recordLists(section({}), () => [lim])[0]).toMatchObject({ names: ["ZZ Lim"], changed: true });
    expect(recordLists(section({ single: true }), () => [lim])).toEqual([]);
    expect(recordLists(section({ sources: ["contacts"] }), () => [lim])).toEqual([]);
  });
});
