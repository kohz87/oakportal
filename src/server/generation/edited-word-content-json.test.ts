import { describe, expect, it } from "vitest";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { editedWordContentJson } from "./edited-word-content-json";

describe("editedWordContentJson", () => {
  it("drops the engine mark of an imported record but keeps it a Word template", () => {
    const edited = editedWordContentJson({ documentEngine: "OAKDOC", oakDoc: { fileName: "ZZ UX TEST.docx" } });
    expect(edited).not.toHaveProperty("documentEngine");
    expect(isOakDocTemplate(edited)).toBe(true);
  });

  it("keeps the oakDoc record of a template", () => {
    const record = { fileName: "ZZ UX TEST.docx", parts: 3 };
    expect(editedWordContentJson({ oakDoc: record })).toEqual({ oakDoc: record });
  });

  it("starts a record when there is none", () => {
    expect(editedWordContentJson(null)).toEqual({ oakDoc: {} });
  });
});
