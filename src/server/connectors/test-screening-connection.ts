import type { z } from "zod";
import type { ConnectorTestOutcome } from "./connector-test-outcome";
import type { screeningValuesSchema } from "./provider-schemas";
import { probeGet } from "./probe-get";

type ScreeningValues = z.output<typeof screeningValuesSchema>;

// A reachability GET to the screening service. It never logs in and runs no search, so it costs no credits and does not try the sign-in.
export async function testScreeningConnection(settings: ScreeningValues): Promise<ConnectorTestOutcome> {
  const res = await probeGet(settings.baseUrl + "/", {});
  return res.status > 0 && res.status < 500
    ? { ok: true, message: "Sentroweb answered. The sign-in is tried at the first check." }
    : { ok: false, message: "Sentroweb could not be reached." };
}
