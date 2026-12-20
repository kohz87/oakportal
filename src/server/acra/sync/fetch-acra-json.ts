import { ACRA_REQUEST_TIMEOUT_MS } from "./acra-sync-config";
import { buildAcraApiHeaders } from "./acra-api-headers";

export interface AcraJsonResponse {
  ok: boolean;
  status: number;
  body: unknown;
}

// One GET to a data.gov.sg API with the timeout covering the body too. The URL is never put in an error, since a presigned one carries credentials.
export async function fetchAcraJson(url: string, apiKey: string | null): Promise<AcraJsonResponse> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ACRA_REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      method: "GET",
      headers: buildAcraApiHeaders(apiKey),
      cache: "no-store",
      // The x-api-key header is not dropped when a redirect changes the host, so a redirect is an error.
      redirect: "error",
      signal: controller.signal,
    });
    const body: unknown = response.ok ? await response.json() : null;
    return { ok: response.ok, status: response.status, body };
  } finally {
    clearTimeout(timer);
  }
}
