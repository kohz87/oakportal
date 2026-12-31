import { describe, expect, it } from "vitest";
import type { ConnectorType } from "@/generated/prisma/client";
import { describeConnectorTest } from "./describe-connector-test";

describe("describeConnectorTest", () => {
  it("names the tenant, the library, the inbox and the calendar, and says nothing is written", () => {
    const { short, full } = describeConnectorTest("SHAREPOINT", {
      tenantId: "zz-tenant",
      siteId: "firm.sharepoint.example,aaa,bbb",
      mailbox: "office@firm.example",
      syncMail: true,
      calendarEnabled: true,
      sendMail: false,
    });
    expect(short).toBe("Read-only check");
    expect(full).toContain("tenant zz-tenant");
    expect(full).toContain("library on firm.sharepoint.example");
    expect(full).toContain("inbox of office@firm.example");
    expect(full).toContain("calendar list of office@firm.example");
    expect(full).toContain("Nothing is written");
    expect(full).toContain("No email is sent");
    expect(full).not.toContain("aaa");
  });

  it("says an email goes to the person only when the box is ticked", () => {
    const { full } = describeConnectorTest("SHAREPOINT", {
      tenantId: "zz-tenant",
      siteId: "firm.sharepoint.example,aaa,bbb",
      mailbox: "office@firm.example",
      sendMail: true,
    });
    expect(full).toContain("only if you switch on the option below and real email goes through this connector");
  });

  it("says only the sign-in is checked when no site or mailbox feature is set", () => {
    const { full } = describeConnectorTest("SHAREPOINT", { tenantId: "zz-tenant" });
    expect(full).toContain("only the sign-in is checked");
  });

  it("gives the SMTP server, port and sign-in user, and says no mail is sent unless the box is ticked", () => {
    const { full } = describeConnectorTest("SMTP", { host: "smtp.firm.example", port: 587, user: "office@firm.example" });
    expect(full).toContain("smtp.firm.example port 587");
    expect(full).toContain("signs in as");
    expect(full).toContain("unless you switch on the option below");
  });

  it("says an OpenRouter test may be billed and names the model", () => {
    const { short, full } = describeConnectorTest("AI", { provider: "openrouter", defaultModel: "zz/model" });
    expect(short).toContain("billed");
    expect(full).toContain("OpenRouter");
    expect(full).toContain("zz/model");
    expect(full).toContain("bill");
  });

  it("says nothing is sent for an AI provider that is not available yet", () => {
    const { full } = describeConnectorTest("AI", { provider: "anthropic" });
    expect(full).toContain("not available yet");
    expect(full).toContain("nothing is sent");
  });

  it("shows only the host of the MAS rates endpoint, never its query", () => {
    const { full } = describeConnectorTest("MAS_RATES", { endpoint: "https://rates.example/api?key=zz-hidden" });
    expect(full).toContain("rates.example");
    expect(full).not.toContain("zz-hidden");
  });

  it("reads an address in a browser without URL.canParse", () => {
    const original = URL.canParse;
    Object.defineProperty(URL, "canParse", { value: undefined, configurable: true, writable: true });
    try {
      expect(describeConnectorTest("SCREENING", { baseUrl: "https://screen.example" }).full).toContain("screen.example");
      expect(describeConnectorTest("MAS_RATES", { endpoint: "not an address" }).full).toContain("the saved address");
    } finally {
      Object.defineProperty(URL, "canParse", { value: original, configurable: true, writable: true });
    }
  });

  it("says the ACRA test reads the collection on data.gov.sg", () => {
    const { full } = describeConnectorTest("ACRA", { datasetId: "zz_old_saved_dataset" });
    expect(full).toContain("ACRA collection");
    expect(full).toContain("data.gov.sg");
    expect(full).not.toContain("zz_old_saved_dataset");
  });

  it("says the screening test runs no search", () => {
    const { full } = describeConnectorTest("SCREENING", { baseUrl: "https://screen.example" });
    expect(full).toContain("screen.example");
    expect(full).toContain("does not sign in. No search is run");
  });

  it("says nothing is contacted for accounting", () => {
    const { full } = describeConnectorTest("ACCOUNTING", {});
    expect(full).toContain("nothing is contacted");
  });

  it("gives a line and a sentence for every connector type, with no undefined or type codes", () => {
    const types: ConnectorType[] = ["AI", "SMTP", "STORAGE", "SHAREPOINT", "MAS_RATES", "ACRA", "SCREENING", "ACCOUNTING"];
    for (const type of types) {
      const { short, full } = describeConnectorTest(type, {});
      expect(short).not.toBe("");
      expect(full).not.toBe("");
      expect(full).not.toContain("undefined");
      expect(full).not.toMatch(/SHAREPOINT|MAS_RATES|SCREENING/);
    }
  });
});
