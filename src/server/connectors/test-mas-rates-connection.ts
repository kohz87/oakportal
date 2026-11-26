import type { z } from "zod";
import { bearerHeaders } from "./bearer-headers";
import type { ConnectorTestOutcome } from "./connector-test-outcome";
import type { masRatesValuesSchema } from "./provider-schemas";
import { probeGet } from "./probe-get";

type MasRatesValues = z.output<typeof masRatesValuesSchema>;

// One GET to the MAS rate endpoint.
export async function testMasRatesConnection(settings: MasRatesValues): Promise<ConnectorTestOutcome> {
  const res = await probeGet(settings.endpoint, bearerHeaders(settings.apiKey));
  return res.ok
    ? { ok: true, message: "The MAS rate endpoint answered." }
    : { ok: false, message: "The MAS rate endpoint did not answer" + (res.status ? " (HTTP " + res.status + ")" : "") + "." };
}
