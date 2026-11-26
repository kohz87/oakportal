import type { z } from "zod";
import { bearerHeaders } from "./bearer-headers";
import type { ConnectorTestOutcome } from "./connector-test-outcome";
import type { acraValuesSchema } from "./provider-schemas";
import { probeGet } from "./probe-get";

type AcraValues = z.output<typeof acraValuesSchema>;

// One lookup of the dataset's metadata on data.gov.sg (CKAN package_show).
export async function testAcraConnection(settings: AcraValues): Promise<ConnectorTestOutcome> {
  const url = "https://data.gov.sg/api/action/package_show?id=" + encodeURIComponent(settings.datasetId);
  const res = await probeGet(url, bearerHeaders(settings.apiKey));
  return res.ok
    ? { ok: true, message: "The ACRA dataset on data.gov.sg was found." }
    : { ok: false, message: "The ACRA dataset could not be read" + (res.status ? " (HTTP " + res.status + ")" : "") + "." };
}
