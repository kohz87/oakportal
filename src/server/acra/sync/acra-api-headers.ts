import { ACRA_USER_AGENT } from "./acra-sync-config";

// Headers for the data.gov.sg API calls. The key goes only here, never to the presigned download link.
export function buildAcraApiHeaders(apiKey: string | null): Record<string, string> {
  return {
    Accept: "application/json",
    "User-Agent": ACRA_USER_AGENT,
    ...(apiKey ? { "x-api-key": apiKey } : {}),
  };
}
