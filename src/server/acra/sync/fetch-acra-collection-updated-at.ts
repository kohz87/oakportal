import { logger } from "@/lib/log/logger";
import { errorMessage } from "@/lib/log/error-message";
import { ACRA_METADATA_URL } from "./acra-sync-config";
import { fetchAcraJson } from "./fetch-acra-json";

// The collection's lastUpdatedAt, or null when it cannot be read (the caller then fails the run and keeps the old data).
export async function fetchAcraCollectionUpdatedAt(apiKey: string | null): Promise<string | null> {
  try {
    const response = await fetchAcraJson(ACRA_METADATA_URL, apiKey);
    if (!response.ok) throw new Error("collection metadata returned " + response.status);
    const data = (response.body as { data?: { collectionMetadata?: { lastUpdatedAt?: unknown } } } | null)?.data;
    const lastUpdatedAt = data?.collectionMetadata?.lastUpdatedAt;
    return typeof lastUpdatedAt === "string" && lastUpdatedAt.trim() ? lastUpdatedAt.trim() : null;
  } catch (err) {
    logger.warn("ACRA collection metadata lookup failed", { error: errorMessage(err) });
    return null;
  }
}
