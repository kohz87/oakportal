import { describe, expect, it } from "vitest";
import { buildSettingsTabProps, type SettingsFormInput } from "./build-settings-tab-props";

// A made-up form in the shape of an import: recipients and attachment mode, no staff mail switch, raw drafts flag.
const importedForm: SettingsFormInput = {
  id: "ZZ-FORM-1",
  settings: {
    notifications: { completionRecipientEmails: ["staff@example.test"], attachmentMode: "link_only" },
    drafts: { enabled: false },
  },
  fields: [
    { id: "f1", key: "name", label: "<p>Full <b>name</b></p>", type: "SHORT_TEXT", validation: null },
    { id: "f2", key: "intro", label: "Intro", type: "PARAGRAPH", validation: null },
    { id: "f3", key: "passport", label: null, type: "FILE_UPLOAD", validation: { uploadFileNameTemplate: "[name] passport" } },
    { id: "f4", key: "photo", label: "Photo", type: "FILE_UPLOAD", validation: { maxFileSizeMb: 5 } },
  ],
};

describe("buildSettingsTabProps", () => {
  it("shows staff mail off for an imported form that has recipients but no switch", () => {
    const props = buildSettingsTabProps(importedForm);
    expect(props.staffEmailOn).toBe(false);
    expect(props.recipients).toEqual(["staff@example.test"]);
    expect(props.attachmentMode).toBe("link_only");
  });

  it("lets Oakportal's own save-later key decide over the imported drafts flag", () => {
    const own = buildSettingsTabProps({ ...importedForm, settings: { saveAndContinue: true, drafts: { enabled: false } } });
    expect(own.saveAndContinue).toBe(true);
    const imported = buildSettingsTabProps({ ...importedForm, settings: { drafts: { enabled: false, autoDeleteDays: 30 } } });
    expect(imported.saveAndContinue).toBe(false);
    expect(imported.autoDeleteDays).toBe(30);
  });

  it("keeps only summary keys that are answerable questions of this form", () => {
    const props = buildSettingsTabProps({
      ...importedForm,
      settings: { responseTable: { summaryFieldKeys: ["name", "intro", "gone", "passport"] } },
    });
    expect(props.summaryKeys).toEqual(["name", "passport"]);
    expect(props.unknownSummaryKeyCount).toBe(2);
    expect(props.answerable.map((item) => item.key)).toEqual(["name", "passport", "photo"]);
  });

  it("lists every question key in form order and strips tags from labels", () => {
    const props = buildSettingsTabProps(importedForm);
    expect(props.questionKeys).toEqual(["name", "intro", "passport", "photo"]);
    expect(props.answerable[0]).toEqual({ key: "name", label: "Full name" });
    expect(props.answerable[1]).toEqual({ key: "passport", label: "passport" });
  });

  it("gives each upload question its own template and leaves the rest out", () => {
    const props = buildSettingsTabProps(importedForm);
    expect(props.uploadQuestions).toEqual([
      { id: "f3", key: "passport", label: "passport", template: "[name] passport" },
      { id: "f4", key: "photo", label: "Photo", template: null },
    ]);
  });

  it("reads the closing time and the file name template from the settings", () => {
    const props = buildSettingsTabProps({
      ...importedForm,
      settings: { acceptingResponses: false, closesAt: "2026-12-25T06:00:00.000Z", fileNaming: { pdfTemplate: "[form_title]" } },
    });
    expect(props.acceptingResponses).toBe(false);
    expect(props.closesAt?.toISOString()).toBe("2026-12-25T06:00:00.000Z");
    expect(props.pdfTemplate).toBe("[form_title]");
  });

  it("offers for file names only the questions whose answer can name a file", () => {
    const props = buildSettingsTabProps({
      ...importedForm,
      fields: [
        ...importedForm.fields,
        { id: "f5", key: "page", label: "Page 2", type: "PAGE_BREAK", validation: null },
        { id: "f6", key: "start", label: "Directors", type: "PAGE_BREAK", inputType: "repeat_start", validation: null },
        { id: "f7", key: "director", label: "Director", type: "SHORT_TEXT", validation: null },
        { id: "f8", key: "end", label: "End", type: "PAGE_BREAK", inputType: "repeat_end", validation: null },
      ],
    });
    expect(props.fileNameQuestions).toEqual([{ key: "name", label: "Full name" }]);
    expect(props.questionKeys).toContain("director");
  });
});
