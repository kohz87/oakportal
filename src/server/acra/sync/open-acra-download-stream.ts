import { ACRA_USER_AGENT } from "./acra-sync-config";
import { isAllowedAcraDownloadUrl } from "./is-allowed-acra-download-url";

// Opens the CSV of one dataset as a byte stream. No API key is sent: the presigned link carries its own signature. Redirects are an error,
// so the host allowlist stays meaningful. The signal stops the download (the caller owns the timeout).
export async function openAcraDownloadStream(
  datasetId: string,
  url: string,
  signal: AbortSignal,
): Promise<ReadableStream<Uint8Array>> {
  if (!isAllowedAcraDownloadUrl(url)) {
    throw new Error("dataset " + datasetId + " download URL is not on an allowed host");
  }
  const response = await fetch(url, {
    method: "GET",
    headers: { "User-Agent": ACRA_USER_AGENT },
    cache: "no-store",
    redirect: "error",
    signal,
  });
  if (!response.ok) throw new Error("dataset " + datasetId + " CSV download returned " + response.status);
  if (!response.body) throw new Error("dataset " + datasetId + " CSV download returned an empty body");
  return response.body;
}
