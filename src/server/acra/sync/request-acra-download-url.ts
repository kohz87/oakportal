import { logger } from "@/lib/log/logger";
import { ACRA_DOWNLOAD_API_HOST, ACRA_POLL_MAX_ATTEMPTS } from "./acra-sync-config";
import { fetchAcraJson } from "./fetch-acra-json";
import { getAcraPollBackoffMs } from "./get-acra-poll-backoff-ms";
import { isAllowedAcraDownloadUrl } from "./is-allowed-acra-download-url";
import { sleepMs } from "./sleep-ms";

interface DownloadBody {
  data?: { status?: unknown; url?: unknown } | null;
}

// The presigned URL for one dataset. Initiate first; when data.gov.sg is still preparing the file, poll until it has a URL.
// A URL outside the allowed hosts is an error, not a download.
export async function requestAcraDownloadUrl(datasetId: string, apiKey: string | null): Promise<string> {
  const accept = (value: unknown): string | null => {
    if (typeof value !== "string" || value === "") return null;
    if (!isAllowedAcraDownloadUrl(value)) {
      throw new Error("dataset " + datasetId + " download URL is not on an allowed host");
    }
    return value;
  };

  const initiate = await fetchAcraJson(ACRA_DOWNLOAD_API_HOST + "/v1/public/api/datasets/" + datasetId + "/initiate-download", apiKey);
  if (initiate.ok) {
    const url = accept((initiate.body as DownloadBody | null)?.data?.url);
    if (url) return url;
  }

  for (let attempt = 0; attempt < ACRA_POLL_MAX_ATTEMPTS; attempt += 1) {
    const poll = await fetchAcraJson(ACRA_DOWNLOAD_API_HOST + "/v1/public/api/datasets/" + datasetId + "/poll-download", apiKey);
    if (!poll.ok) throw new Error("dataset " + datasetId + " download poll returned " + poll.status);
    const data = (poll.body as DownloadBody | null)?.data;
    const url = accept(data?.url);
    if (url) return url;
    if (data?.status !== "DOWNLOAD_PROCESSING") {
      throw new Error("dataset " + datasetId + " download returned unexpected status: " + String(data?.status ?? "unknown"));
    }
    logger.info("ACRA dataset still preparing", { datasetId, attempt: attempt + 1 });
    await sleepMs(getAcraPollBackoffMs());
  }
  throw new Error("dataset " + datasetId + " download did not become ready");
}
