import fc from "fast-check";
import { describe, expect, it } from "vitest";
import type { FormField } from "@/generated/prisma/client";
import { buildAskedQuestions } from "@/server/forms/asked/build-asked-questions";
import { responseQuestions } from "@/server/forms/asked/response-questions";
import { exportColumns } from "./export-columns";
import { responseExportRow } from "./response-export-row";

const FIXED = 8;
const field = (key: string, label: string): FormField => ({ id: key, key, label, type: "SHORT_TEXT", options: null, validation: null, condition: null, inputType: null, subtext: null, layoutWidth: 100 }) as unknown as FormField;
const response = (today: FormField[], asked: FormField[] | null, answers: Record<string, unknown>) => ({ answers, questions: responseQuestions({ today, asked: asked === null ? null : buildAskedQuestions(asked, answers), answers }) });
const cells = (today: FormField[], list: ReturnType<typeof response>[]) => {
  const columns = exportColumns(today, list);
  const row = { reference: "", status: "", submittedAt: new Date(0), respondentName: null, respondentEmail: null, tags: [], attachmentNames: [] };
  return { header: columns.map((column) => column.label), rows: list.map((entry) => responseExportRow({ row, answers: entry.answers, questions: entry.questions, columns, uploadNames: new Map() }).slice(FIXED)) };
};

describe("exportColumns", () => {
  it("gives an answer under another wording its own column beside today's, and a removed question one at the end", () => {
    const today = [field("pep", "Are you free of PEP links?"), field("name", "Name")];
    const old = [field("pep", "Are you a PEP?"), field("name", "name"), field("nominee", "Whose nominee are you?")];
    const sheet = cells(today, [response(today, old, { pep: "No", name: "Mei", nominee: "Mr X" }), response(today, today, { pep: "Yes", name: "Kumar" }), response(today, null, { pep: "Maybe" })]);
    expect(sheet.header).toEqual(["Are you free of PEP links?", "Are you a PEP? (earlier wording)", "Name", "Whose nominee are you? (no longer on the form)"]);
    expect(sheet.rows).toEqual([["", "No", "Mei", "Mr X"], ["Yes", "", "Kumar", ""], ["Maybe", "", "", ""]]);
  });

  it("keeps the answer of a question whose key an information block or a hidden question has now", () => {
    const old = [field("declaration", "Do you declare it?")];
    for (const type of ["PARAGRAPH", "HIDDEN"]) {
      const today = [{ ...field("declaration", "Declaration"), type } as FormField];
      expect(cells(today, [response(today, old, { declaration: "Yes" })])).toEqual({ header: ["Do you declare it? (no longer on the form)"], rows: [["Yes"]] });
      if (type === "PARAGRAPH") expect(cells(today, [response(today, null, { declaration: "Yes" })]).rows).toEqual([["Yes"]]);
    }
  });

  it("adds nothing when no wording changed", () => {
    const today = [field("a", "A"), field("b", "A")];
    expect(cells(today, [response(today, today, { a: "1", b: "2" })])).toEqual({ header: ["A", "A (2)"], rows: [["1", "2"]] });
  });

  it("puts every answer in exactly one column, and headings are never the same", () => {
    const label = fc.constantFrom("Name", "name ", "Full name", "Name (earlier wording)", "Role");
    const form = fc.uniqueArray(fc.record({ key: fc.constantFrom("a", "b", "c", "d"), label }), { selector: (entry) => entry.key, maxLength: 4 });
    fc.assert(
      fc.property(form, fc.array(form, { maxLength: 5 }), (now, sent) => {
        const today = now.map((entry) => field(entry.key, entry.label));
        const list = sent.map((asked) => response(today, asked.map((entry) => field(entry.key, entry.label)), Object.fromEntries(asked.map((entry) => [entry.key, "answer " + entry.key]))));
        const sheet = cells(today, list);
        expect(new Set(sheet.header).size).toBe(sheet.header.length);
        sheet.rows.forEach((row, index) => expect(row.filter((text) => text !== "").sort()).toEqual(sent[index]!.map((entry) => "answer " + entry.key).sort()));
      }),
    );
  });
});
