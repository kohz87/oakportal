import { describe, expect, it } from "vitest";
import { microsoft365ValuesSchema } from "./microsoft-365-values-schema";
import { DESTINATION_KEYS } from "./destination-keys";

const base = { tenantId: "t", clientId: "c", clientSecret: "s" };

describe("Microsoft 365 values", () => {
  it("accepts settings saved before the mailbox existed and switches everything off", () => {
    const parsed = microsoft365ValuesSchema.parse({ ...base, siteId: "site-1", driveId: "" });
    expect(parsed).toMatchObject({ siteId: "site-1", mailbox: "", sendMail: false, syncMail: false, calendarEnabled: false, signInEnabled: false, sharePointEnabled: false, lookbackDays: 30, calendarName: "Oakportal deadlines" });
  });

  it("does not need a SharePoint site", () => {
    expect(microsoft365ValuesSchema.safeParse(base).success).toBe(true);
  });

  it("keeps SharePoint filing off unless it is switched on, and the switch needs a site ID, with the message on the site field", () => {
    expect(microsoft365ValuesSchema.parse({ ...base, siteId: "site-1" }).sharePointEnabled).toBe(false);
    expect(microsoft365ValuesSchema.safeParse({ ...base, siteId: "site-1", sharePointEnabled: true }).success).toBe(true);
    const result = microsoft365ValuesSchema.safeParse({ ...base, sharePointEnabled: true });
    expect(result.success).toBe(false);
    expect(result.error?.issues.map((i) => i.path.join("."))).toEqual(["siteId"]);
  });

  it("refuses a switch that needs the mailbox, with the message on the mailbox field", () => {
    for (const key of ["sendMail", "syncMail", "calendarEnabled"]) {
      const result = microsoft365ValuesSchema.safeParse({ ...base, [key]: true });
      expect(result.success).toBe(false);
      expect(result.error?.issues.map((i) => i.path.join("."))).toEqual(["mailbox"]);
    }
  });

  it("lets sign-in be switched on without a mailbox, and any switch with one", () => {
    expect(microsoft365ValuesSchema.safeParse({ ...base, tenantId: "11111111-1111-4111-8111-111111111111", signInEnabled: true }).success).toBe(true);
    expect(microsoft365ValuesSchema.safeParse({ ...base, mailbox: "Office@Firm.example", sendMail: true, syncMail: true, calendarEnabled: true }).data?.mailbox).toBe("office@firm.example");
  });

  it("still parses sign-in on with a tenant given as a domain name: mail and calendar read the same settings (sign-in checks the GUID when saving)", () => {
    const result = microsoft365ValuesSchema.safeParse({ ...base, tenantId: "firm.onmicrosoft.com", signInEnabled: true, mailbox: "office@firm.example", syncMail: true });
    expect(result.success).toBe(true);
  });

  it("checks the mailbox address and the look-back range", () => {
    expect(microsoft365ValuesSchema.safeParse({ ...base, mailbox: "not-an-address" }).success).toBe(false);
    for (const lookbackDays of [0, 366, 1.5, "x"]) expect(microsoft365ValuesSchema.safeParse({ ...base, lookbackDays }).success).toBe(false);
    for (const lookbackDays of [1, "365", 30]) expect(microsoft365ValuesSchema.safeParse({ ...base, lookbackDays }).success).toBe(true);
  });

  it("falls back to the default calendar name when it is blank", () => {
    expect(microsoft365ValuesSchema.parse({ ...base, calendarName: "   " }).calendarName).toBe("Oakportal deadlines");
  });

  it("still keys the saved secret to the tenant", () => {
    expect(DESTINATION_KEYS.SHAREPOINT).toEqual(["tenantId"]);
  });
});
