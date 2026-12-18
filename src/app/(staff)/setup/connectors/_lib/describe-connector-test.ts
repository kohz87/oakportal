import type { ConnectorType } from "@/generated/prisma/client";
import { PROVIDER_NAMES } from "@/server/connectors/provider-labels";

export interface ConnectorTestDescription {
  /** The list row's line. */
  short: string;
  /** The drawer's sentences, above Test. */
  full: string;
}

// Says before it runs where a connector test goes and whether it reads or writes. Matches server/connectors/run-connector-test.ts.
export function describeConnectorTest(type: ConnectorType, values: Record<string, unknown>): ConnectorTestDescription {
  const text = (key: string): string | null => {
    const value = values[key];
    return typeof value === "string" && value.trim() !== "" ? value.trim() : null;
  };
  // Only the host of an address is shown, never its path or query.
  const hostOf = (key: string): string => {
    const value = text(key);
    // Not URL.canParse: this runs in the browser, and older Safari does not have it.
    try {
      return new URL(value ?? "").host || "the saved address";
    } catch {
      return "the saved address";
    }
  };
  const joinList = (items: string[]): string =>
    items.length <= 1 ? items.join("") : items.slice(0, -1).join(", ") + " and " + items[items.length - 1];
  switch (type) {
    case "SHAREPOINT": {
      const mailbox = text("mailbox");
      const targets: string[] = [];
      const siteId = text("siteId");
      if (siteId) targets.push("the SharePoint library on " + siteId.split(",")[0]);
      if (values.syncMail === true && mailbox) targets.push("the inbox of " + mailbox);
      if (values.calendarEnabled === true && mailbox) targets.push("the calendar list of " + mailbox);
      const tenant = text("tenantId");
      let full = "Read-only: signs in to Microsoft 365" + (tenant ? " tenant " + tenant : "");
      full += targets.length > 0
        ? " and reads " + joinList(targets) + ". Nothing is written there."
        : ". No site, inbox or calendar is switched on, so only the sign-in is checked. Nothing is written there.";
      full += values.sendMail === true && mailbox
        ? " An email is sent from " + mailbox + " to you only if you switch on the option below and real email goes through this connector."
        : " No email is sent.";
      return { short: "Read-only check", full };
    }
    case "SMTP": {
      const host = text("host") ?? "the saved SMTP server";
      const port = typeof values.port === "number" || typeof values.port === "string" ? String(values.port).trim() : "";
      const user = text("user");
      return {
        short: "Read-only check",
        full: "Connects to " + host + (port ? " port " + port : "") + (user ? " and signs in as " + user : "")
          + ". No mail is sent unless you switch on the option below; then one test message goes to you.",
      };
    }
    case "AI": {
      const provider = text("provider") ?? "";
      if (provider === "openrouter") {
        return {
          short: "Test prompt, may be billed",
          full: "Sends one short test prompt to OpenRouter using " + (text("defaultModel") ?? "the default model") + ". The provider may bill it.",
        };
      }
      return {
        short: "Nothing is contacted",
        full: "The " + (PROVIDER_NAMES[provider] ?? "chosen") + " AI provider is not available yet, so nothing is sent.",
      };
    }
    case "MAS_RATES":
      return { short: "Read-only check", full: "Read-only: sends one request to " + hostOf("endpoint") + "." };
    case "ACRA": {
      const datasetId = text("datasetId");
      return {
        short: "Read-only check",
        full: "Read-only: looks up " + (datasetId ? "the dataset " + datasetId : "the ACRA dataset") + " on data.gov.sg.",
      };
    }
    case "SCREENING":
      return {
        short: "Read-only check",
        full: "Read-only: sends one request to " + hostOf("baseUrl") + " to see that it answers. No search is run, so no credits are used.",
      };
    default:
      return { short: "Nothing is contacted", full: "There is no test for this connector yet, so nothing is contacted." };
  }
}
