import { describe, expect, it } from "vitest";
import { companyVerificationText } from "./company-verification-text";

const both = { acra: true, bizfile: true };

describe("companyVerificationText", () => {
  it("says Not verified when nothing backs the company", () => {
    const text = companyVerificationText("LIVE", { acra: null, bizfile: null, checked: both });
    expect(text.badge).toBe("Not verified");
    expect(text.profileSubtitle).toBe("Not verified");
    expect(text.tooltip).toContain("no ACRA record or BizFile import");
  });
  it("says Oakportal holds no ACRA data, rather than that there is no record, while the ACRA copy is empty", () => {
    const text = companyVerificationText("LIVE", { acra: null, bizfile: null, checked: both, acraEmpty: true });
    expect(text.badge).toBe("Not verified");
    expect(text.tooltip).toBe("Oakportal holds no ACRA data yet");
  });
  it("says Not checked, not Not verified, when a source could not be read", () => {
    const text = companyVerificationText("LIVE", { acra: null, bizfile: null, checked: { acra: false, bizfile: true } });
    expect(text.badge).toBe("Not checked");
    expect(text.profileSubtitle).toBe("Not checked");
  });
  it("shows ACRA's own status and date, and notes when Oakportal differs", () => {
    const same = companyVerificationText("LIVE", { acra: { entityStatus: "Live", dataAsOf: "2026-11-27" }, bizfile: null, checked: both });
    expect(same.badge).toBe("Live on ACRA, data as of 27 Nov 2026");
    expect(same.tooltip).not.toContain("Oakportal has");
    expect(same.profileSubtitle).toBe("From ACRA, data as of 27 Nov 2026");
    const differs = companyVerificationText("LIVE", { acra: { entityStatus: "Struck Off", dataAsOf: "2026-11-27" }, bizfile: null, checked: both });
    expect(differs.badge).toBe("Struck off on ACRA, data as of 27 Nov 2026");
    expect(differs.tooltip).toContain("Oakportal has this company as live.");
  });
  it("names BizFile with its date when only a BizFile backs it", () => {
    const text = companyVerificationText("STRUCK_OFF", { acra: null, bizfile: { at: "2026-11-20T04:00:00.000Z" }, checked: both });
    expect(text.badge).toBe("Struck off per BizFile, 20 Nov 2026");
    expect(text.profileSubtitle).toBe("From BizFile, 20 Nov 2026");
  });
  it("joins both sources in the tooltip", () => {
    const text = companyVerificationText("LIVE", { acra: { entityStatus: "Live", dataAsOf: "2026-11-27" }, bizfile: { at: new Date("2026-11-20T04:00:00Z") }, checked: both });
    expect(text.tooltip).toContain("data as of 27 Nov 2026");
    expect(text.tooltip).toContain("BizFile saved on 20 Nov 2026");
  });
});
