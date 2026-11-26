import type { z } from "zod";
import { bearerHeaders } from "./bearer-headers";
import type { ConnectorTestOutcome } from "./connector-test-outcome";
import type { screeningValuesSchema } from "./provider-schemas";
import { probeGet } from "./probe-get";

type ScreeningValues = z.output<typeof screeningValuesSchema>;

// A reachability GET to the screening service. It never logs in and runs no search, so it costs no credits.
export async function testScreeningConnection(settings: ScreeningValues): Promise<ConnectorTestOutcome> {
  const res = await probeGet(settings.baseUrl + "/", bearerHeaders(settings.apiKey));
  return res.status > 0 && res.status < 500
    ? { ok: true, message: "The screening service answered." }
    : { ok: false, message: "The screening service could not be reached" + (res.status ? " (HTTP " + res.status + ")" : "") + "." };
}
