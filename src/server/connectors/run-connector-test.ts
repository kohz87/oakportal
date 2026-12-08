import type { ConnectorType } from "@/generated/prisma/client";
import { microsoft365ValuesSchema } from "./microsoft-365-values-schema";
import { aiValuesSchema, acraValuesSchema, masRatesValuesSchema, screeningValuesSchema, smtpValuesSchema } from "./provider-schemas";
import type { ConnectorTestOutcome } from "./connector-test-outcome";
import { testAcraConnection } from "./test-acra-connection";
import { testAiConnection } from "./test-ai-connection";
import { testMasRatesConnection } from "./test-mas-rates-connection";
import { testScreeningConnection } from "./test-screening-connection";
import { testMicrosoft365Connection } from "./test-microsoft-365-connection";
import { testSmtpConnection } from "./test-smtp-connection";

const INCOMPLETE: ConnectorTestOutcome = { ok: false, message: "The settings are incomplete. Save them first." };

// Runs the test for one connector type. Settings that fail validation, and any unexpected error, give a fixed message.
export async function runConnectorTest(
  type: ConnectorType,
  config: Record<string, unknown>,
  testRecipient?: string,
  realMailUsesThis = true,
): Promise<ConnectorTestOutcome> {
  try {
    switch (type) {
      case "SMTP": {
        const parsed = smtpValuesSchema.safeParse(config);
        return parsed.success ? await testSmtpConnection(parsed.data, testRecipient) : INCOMPLETE;
      }
      case "AI": {
        const parsed = aiValuesSchema.safeParse(config);
        return parsed.success ? await testAiConnection(parsed.data) : INCOMPLETE;
      }
      case "SHAREPOINT": {
        const parsed = microsoft365ValuesSchema.safeParse(config);
        return parsed.success ? await testMicrosoft365Connection(parsed.data, {}, testRecipient, realMailUsesThis) : INCOMPLETE;
      }
      case "MAS_RATES": {
        const parsed = masRatesValuesSchema.safeParse(config);
        return parsed.success ? await testMasRatesConnection(parsed.data) : INCOMPLETE;
      }
      case "ACRA": {
        const parsed = acraValuesSchema.safeParse(config);
        return parsed.success ? await testAcraConnection(parsed.data) : INCOMPLETE;
      }
      case "SCREENING": {
        const parsed = screeningValuesSchema.safeParse(config);
        return parsed.success ? await testScreeningConnection(parsed.data) : INCOMPLETE;
      }
      case "ACCOUNTING":
        return { ok: false, message: "Accounting connectors are planned and cannot be tested yet." };
      case "STORAGE":
        return { ok: false, message: "File storage connectors cannot be tested here yet." };
    }
  } catch {
    return { ok: false, message: "The test could not finish. Try again." };
  }
}
