import type { ConnectorType } from "@/generated/prisma/client";
import type { ConnectorDto } from "@/server/connectors/connector-dto";
import { AcraFields } from "./AcraFields";
import { AiFields } from "./AiFields";
import { MasRatesFields } from "./MasRatesFields";
import { ScreeningFields } from "./ScreeningFields";
import { Microsoft365Fields } from "./Microsoft365Fields";
import { SmtpFields } from "./SmtpFields";

export interface ConnectorFieldsByTypeProps {
  type: ConnectorType;
  connector: ConnectorDto | null;
  errors: Record<string, string[]>;
  redirectUri?: string | null;
}

// Picks the fields for one connector type. Saved values fill the inputs; secrets show only "set".
export function ConnectorFieldsByType({ type, connector, errors, redirectUri }: ConnectorFieldsByTypeProps) {
  const values = connector?.values ?? {};
  const secretsSet = connector?.secretsSet ?? {};
  switch (type) {
    case "AI":
      return <AiFields values={values} secretsSet={secretsSet} errors={errors} />;
    case "SMTP":
      return <SmtpFields values={values} secretsSet={secretsSet} errors={errors} />;
    case "SHAREPOINT":
      return <Microsoft365Fields values={values} secretsSet={secretsSet} errors={errors} redirectUri={redirectUri} />;
    case "MAS_RATES":
      return <MasRatesFields values={values} secretsSet={secretsSet} errors={errors} />;
    case "ACRA":
      return <AcraFields values={values} secretsSet={secretsSet} errors={errors} />;
    case "SCREENING":
      return <ScreeningFields values={values} secretsSet={secretsSet} errors={errors} />;
    case "ACCOUNTING":
    case "STORAGE":
      return <p className="foot-note">This connector type cannot be set up yet.</p>;
  }
}
