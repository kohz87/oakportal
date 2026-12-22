import { describe, expect, it } from "vitest";
import { idFieldsInTemplate } from "./id-fields-in-template";

const NONE = { content: "", partials: [], controlTags: null };

describe("idFieldsInTemplate", () => {
  it("reads the control tags of a Word template", () => {
    expect(idFieldsInTemplate({ ...NONE, controlTags: ["selectedDirector.identificationNumber", "company.name", "director.identificationNumber", "director.identificationNumber"] })).toEqual([
      "director.identificationNumber",
      "selectedDirector.identificationNumber",
    ]);
  });

  it("finds an app-made template's token in its content", () => {
    expect(idFieldsInTemplate({ ...NONE, content: "<p>{{ officer.idNumber }}</p>" })).toEqual(["officer.idNumber"]);
  });

  it("finds the token in an included partial, and under another alias", () => {
    expect(idFieldsInTemplate({ ...NONE, content: "<p>Hi</p>", partials: ["<p>{{ signer.idNumber}}</p>"] })).toEqual(["officer.idNumber"]);
  });

  it("names a picked person's own number, so the officers' numbers are not read for it", () => {
    const supplied = ["nominee.idNumber", "nominee.identificationNumber"];
    expect(idFieldsInTemplate({ ...NONE, content: "<p>{{ nominee.idNumber }}</p>", supplied })).toEqual(["nominee.idNumber"]);
    expect(idFieldsInTemplate({ ...NONE, content: "<p>{{nominee.identificationNumber}} {{officer.idNumber}}</p>", supplied })).toEqual(["nominee.identificationNumber", "officer.idNumber"]);
    // The same name used for a repeat block's item may be either, so both are read.
    expect(idFieldsInTemplate({ ...NONE, content: "<p>{{#each officers as nominee}}</p><p>{{nominee.idNumber}}</p>", supplied })).toEqual(["nominee.idNumber", "officer.idNumber"]);
  });

  it("returns nothing when no ID number is printed", () => {
    expect(idFieldsInTemplate({ ...NONE, content: "<p>{{ company.name }}</p>" })).toEqual([]);
    expect(idFieldsInTemplate({ ...NONE, controlTags: ["company.name"] })).toEqual([]);
  });
});
