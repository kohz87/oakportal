import { describe, expect, it } from "vitest";
import { describeSettingsChange } from "./describe-settings-change";

const TITLE = "ZZ UX TEST Settings and signature";

describe("describeSettingsChange", () => {
  it("writes one line per group", () => {
    expect(describeSettingsChange({ completion: { successTitle: "Thanks" } }, TITLE)).toBe("Changed the thank-you page on " + TITLE);
    expect(describeSettingsChange({ drafts: { enabled: true } }, TITLE)).toBe("Changed saved drafts on " + TITLE);
    expect(describeSettingsChange({ closesAt: null }, TITLE)).toBe("Changed when " + TITLE + " closes");
    expect(describeSettingsChange({ hideLogo: true }, TITLE)).toBe("Changed the logo and footer on " + TITLE);
    expect(describeSettingsChange({ fileNaming: { pdfTemplate: "x" } }, TITLE)).toBe("Changed file names on " + TITLE);
    expect(describeSettingsChange({ responseTable: { columnOrder: [] } }, TITLE)).toBe("Changed the responses list columns on " + TITLE);
  });

  it("says staff emails are turned on when only the switch is set", () => {
    expect(describeSettingsChange({ notifications: { staffEmailEnabled: true } }, TITLE)).toBe("Turned staff emails on for " + TITLE);
    expect(describeSettingsChange({ notifications: { staffEmailEnabled: false } }, TITLE)).toBe("Turned staff emails off for " + TITLE);
  });

  it("says changed settings when two groups change", () => {
    expect(describeSettingsChange({ hideLogo: true, drafts: { enabled: false } }, TITLE)).toBe("Changed settings on " + TITLE);
  });

  it("never prints a recipient address", () => {
    const line = describeSettingsChange({ notifications: { completionRecipientEmails: ["person@example.test"] } }, TITLE);
    expect(line).toBe("Changed staff emails on " + TITLE);
    expect(line).not.toContain("@");
  });
});

describe("describeSettingsChange and the respondent name", () => {
  it("has its own sentence", () => {
    expect(describeSettingsChange({ respondent: { nameFieldKeys: [] } }, "ZZ")).toBe("Changed the respondent name on ZZ");
  });
});
