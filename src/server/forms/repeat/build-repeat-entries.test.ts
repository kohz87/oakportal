import { describe, expect, it } from "vitest";
import type { FormField } from "@/generated/prisma/client";
import { readRepeatSections } from "./read-repeat-sections";
import { buildRepeatEntries } from "./build-repeat-entries";

// Made-up questions: a section "dirs" with a name, a role dropdown and a share class shown only for a corporate role.
const base = { workspaceId: "w", formId: "f", helpText: null, placeholder: null, hideLabel: false, isReadOnly: false, isIdNumber: false, options: [], mapTo: null, inputType: null, validation: {} } as const;
const row = (id: string, type: string, extra: Partial<FormField> = {}): FormField =>
  ({ ...base, id, key: id, type, label: id, isRequired: false, condition: null, position: 0, ...extra }) as unknown as FormField;
const start = row("dirs", "PAGE_BREAK", { inputType: "repeat_start", validation: { repeatItemLabel: "Director" } });
const end = row("dirs_end", "PAGE_BREAK", { inputType: "repeat_end" });
const name = row("name", "SHORT_TEXT", { label: "Name" });
const role = row("role", "SHORT_TEXT", { label: "Role" });
const share = row("share", "SHORT_TEXT", { label: "Share class", condition: { fieldKey: "role", equals: "Corporate" } });
const fields = [start, name, role, share, end];
const section = readRepeatSections(fields)[0]!;

describe("buildRepeatEntries", () => {
  it("makes one card per entry titled with the item label", () => {
    const data = buildRepeatEntries(section, fields, { name: ["Ann", "Bo"], role: ["Director", "Director"] });
    expect(data.entries.map((entry) => entry.title)).toEqual(["Director 1", "Director 2"]);
    expect(data.entries[1]!.rows).toEqual([
      { key: "name", label: "Name", value: "Bo", signatureSrc: null },
      { key: "role", label: "Role", value: "Director", signatureSrc: null },
    ]);
  });

  it("reads Oakcloud arrays with a null hole", () => {
    const data = buildRepeatEntries(section, fields, { name: ["Ann", null, "Cy"] });
    expect(data.entries.map((entry) => entry.number)).toEqual([1, 3]);
  });

  it("reads a legacy flat single row as one entry", () => {
    const data = buildRepeatEntries(section, fields, { name: "Ann" });
    expect(data.entries).toHaveLength(1);
    expect(data.entries[0]!.rows[0]).toMatchObject({ key: "name", value: "Ann" });
  });

  it("leaves out a blank entry but keeps the numbering", () => {
    const data = buildRepeatEntries(section, fields, { name: ["Ann", "", "Cy"] });
    expect(data.entries.map((entry) => entry.title)).toEqual(["Director 1", "Director 3"]);
  });

  it("leaves out a question a rule hides in that entry, unless it has an answer", () => {
    const hidden = buildRepeatEntries(section, fields, { name: ["Ann"], role: ["Director"] });
    expect(hidden.entries[0]!.rows.map((row) => row.key)).toEqual(["name", "role"]);
    const answered = buildRepeatEntries(section, fields, { name: ["Ann"], role: ["Corporate"], share: ["A"] });
    expect(answered.entries[0]!.rows.map((row) => row.key)).toEqual(["name", "role", "share"]);
  });

  it("uses the word Entry when there is no item label", () => {
    const plain = readRepeatSections([{ ...start, validation: {} }, name, end] as FormField[])[0]!;
    expect(buildRepeatEntries(plain, [], { name: ["Ann"] }).entries[0]!.title).toBe("Entry 1");
  });

  it("gives no entries when nothing is stored", () => {
    expect(buildRepeatEntries(section, fields, {}).entries).toEqual([]);
  });
});

describe("buildRepeatEntries: answers an import stored for a refused type", () => {
  it("shows a stored name check, file and signature, and still leaves out a hidden question", () => {
    const check = row("check", "COMPANY_NAME_CHECK", { label: "Company name" });
    const upload = row("doc", "FILE_UPLOAD", { label: "Document" });
    const sign = row("sig", "SIGNATURE", { label: "Signature" });
    const hiddenField = row("secret", "HIDDEN", { label: "Secret" });
    const all = [start, name, check, upload, sign, hiddenField, end];
    const result = buildRepeatEntries(readRepeatSections(all)[0]!, all, { name: ["Ann"], check: ["Acme Test Pte Ltd"], doc: ["file-id"], sig: ["data:image/png;base64,AAAA"], secret: ["x"] });
    expect(result.entries[0]!.rows).toEqual([
      { key: "name", label: "Name", value: "Ann", signatureSrc: null },
      { key: "check", label: "Company name", value: "Acme Test Pte Ltd", signatureSrc: null },
      { key: "doc", label: "Document", value: "1 file", signatureSrc: null },
      { key: "sig", label: "Signature", value: "Signed", signatureSrc: "data:image/png;base64,AAAA" },
    ]);
  });
});
