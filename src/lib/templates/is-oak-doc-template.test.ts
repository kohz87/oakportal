import { describe, expect, it } from "vitest";
import { isOakDocTemplate } from "./is-oak-doc-template";

describe("isOakDocTemplate", () => {
  it("recognises an Oakcloud Word template", () => {
    expect(isOakDocTemplate({ oakDoc: { sha256: "x", fileName: "a.docx", fieldTags: [] }, oakDocPartials: [] })).toBe(true);
  });
  it("is false for editor documents and anything else", () => {
    expect(isOakDocTemplate({ type: "doc", content: [] })).toBe(false);
    expect(isOakDocTemplate(null)).toBe(false);
    expect(isOakDocTemplate("oakDoc")).toBe(false);
    expect(isOakDocTemplate([{ oakDoc: {} }])).toBe(false);
    expect(isOakDocTemplate({ oakDoc: "x" })).toBe(false);
  });
});
