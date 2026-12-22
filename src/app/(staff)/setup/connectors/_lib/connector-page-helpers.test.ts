import { describe, expect, it } from "vitest";
import type { ConnectorDto } from "@/server/connectors/connector-dto";
import { buildConnectorGroups } from "./build-connector-groups";
import { readConnectorFormValues } from "./read-connector-form-values";
import { readConnectorSearch } from "./read-connector-search";

function dto(type: ConnectorDto["type"], name: string): ConnectorDto {
  return {
    id: name.toLowerCase(),
    type,
    name,
    provider: "x",
    providerLabel: name,
    isDefault: false,
    status: "ENABLED",
    calls: 0,
    lastUsedAt: null,
    lastTestedAt: null,
    lastTestStatus: null,
    lastTestMessage: null,
    values: {},
    secretsSet: {},
    modelIds: [],
  };
}

describe("readConnectorSearch", () => {
  it("reads the usage tab, an open configure drawer and the Add connector type", () => {
    expect(readConnectorSearch({ tab: "usage" })).toMatchObject({ tab: "usage", editing: null, isNew: false });
    expect(readConnectorSearch({ editing: "conn-1" })).toMatchObject({ tab: "connectors", editing: "conn-1" });
    expect(readConnectorSearch({ new: "1", type: "SMTP" })).toMatchObject({ isNew: true, newType: "SMTP" });
  });

  it("falls back to AI for an unknown type", () => {
    expect(readConnectorSearch({ new: "1", type: "NOPE" }).newType).toBe("AI");
  });
});

describe("readConnectorFormValues", () => {
  it("reads the SMTP checkbox and trims text", () => {
    const form = new FormData();
    form.set("type", "SMTP");
    form.set("host", "  smtp.harbourline.example ");
    form.set("port", "587");
    form.set("secure", "on");
    form.set("pass", "");
    form.set("fromAddress", "office@harbourline.example");
    const parsed = readConnectorFormValues(form);
    expect(parsed.id).toBeUndefined();
    expect(parsed.values).toMatchObject({ host: "smtp.harbourline.example", port: "587", secure: true, pass: "" });
  });

  it("reads an unchecked SMTP box as false", () => {
    const form = new FormData();
    form.set("type", "SMTP");
    expect(readConnectorFormValues(form).values.secure).toBe(false);
  });

  it("reads the Microsoft 365 text, number and tick boxes; an unticked box is off", () => {
    const form = new FormData();
    form.set("type", "SHAREPOINT");
    form.set("tenantId", "t");
    form.set("mailbox", " office@firm.example ");
    form.set("lookbackDays", "14");
    form.set("syncMail", "on");
    form.set("calendarName", "Firm deadlines");
    const { values } = readConnectorFormValues(form);
    expect(values).toMatchObject({ tenantId: "t", mailbox: "office@firm.example", lookbackDays: "14", calendarName: "Firm deadlines", sendMail: false, syncMail: true, calendarEnabled: false, signInEnabled: false, sharePointEnabled: false });
  });

  it("gathers the AI purpose models and keeps the connector id for an update", () => {
    const form = new FormData();
    form.set("connectorId", "conn-9");
    form.set("type", "AI");
    form.set("provider", "openrouter");
    form.set("defaultModel", "example/model-a");
    form.set("purpose_bizfile-extraction", " example/model-b ");
    const parsed = readConnectorFormValues(form);
    expect(parsed.id).toBe("conn-9");
    expect(parsed.values.purposeModels).toEqual({ "bizfile-extraction": "example/model-b", "signature-placement": "", "form-review": "" });
  });
});

describe("buildConnectorGroups", () => {
  it("sorts connectors into the mockup's cards and lists planned accounting providers", () => {
    const groups = buildConnectorGroups([dto("AI", "OpenRouter"), dto("SMTP", "SMTP email"), dto("STORAGE", "Disk")]);
    expect(groups.map((group) => group.label)).toEqual([
      "AI providers",
      "Microsoft 365",
      "Storage and email",
      "Rates and company data",
      "Accounting",
    ]);
    expect(groups[0]?.connectors.map((c) => c.name)).toEqual(["OpenRouter"]);
    expect(groups[1]?.connectors).toEqual([]);
    expect(groups[2]?.connectors.map((c) => c.name)).toEqual(["SMTP email", "Disk"]);
    expect(groups[4]?.planned.map((p) => p.name)).toEqual(["Xero", "QuickBooks"]);
  });
});
