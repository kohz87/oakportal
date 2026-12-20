import type { z } from "zod";
import { ACRA_METADATA_URL } from "@/server/acra/sync/acra-sync-config";
import { buildAcraApiHeaders } from "@/server/acra/sync/acra-api-headers";
import type { ConnectorTestOutcome } from "./connector-test-outcome";
import type { acraValuesSchema } from "./provider-schemas";
import { probeGet } from "./probe-get";

type AcraValues = z.output<typeof acraValuesSchema>;

// One read of the metadata of the data.gov.sg collection the ACRA sync uses, with the same headers as the sync (the browser User-Agent
// and, when there is one, x-api-key). That address answers without a key, so a pass proves the collection is reachable, not that the key
// is valid; the message says so when a key is saved.
export async function testAcraConnection(settings: AcraValues): Promise<ConnectorTestOutcome> {
  const res = await probeGet(ACRA_METADATA_URL, buildAcraApiHeaders(settings.apiKey || null));
  return res.ok
    ? {
        ok: true,
        message:
          "The ACRA collection on data.gov.sg was found." + (settings.apiKey ? " This read does not check the API key itself; the key is sent with every sync." : ""),
      }
    : { ok: false, message: "The ACRA collection could not be read" + (res.status ? " (HTTP " + res.status + ")" : "") + "." };
}
