import { describe, expect, it } from "vitest";
import { templateRowHref } from "./template-row-href";

const plain = { id: "t1", isActive: true, wordTemplate: false, wordFileMissing: false };
const missing = { id: "t2", isActive: true, wordTemplate: true, wordFileMissing: true };
const word = { id: "t3", isActive: true, wordTemplate: true, wordFileMissing: false };

describe("templateRowHref", () => {
  it("opens Generate with the template while the switch says Generate", () => {
    expect(templateRowHref(plain, false)).toBe("/documents/generate?template=t1");
    expect(templateRowHref(word, false)).toBe("/documents/generate?template=t3");
  });
  it("opens the template's page while the switch says Edit", () => {
    expect(templateRowHref(plain, true)).toBe("/setup/templates/t1");
    expect(templateRowHref(word, true)).toBe("/setup/templates/t3");
  });
  it("opens the page of a template that is off, which nothing can be generated from", () => {
    expect(templateRowHref({ ...plain, isActive: false }, false)).toBe("/setup/templates/t1");
  });
  it("always opens the page of a Word template whose file is missing", () => {
    expect(templateRowHref(missing, false)).toBe("/setup/templates/t2");
    expect(templateRowHref(missing, true)).toBe("/setup/templates/t2");
  });
});
