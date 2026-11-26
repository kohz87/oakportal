import { decryptText } from "@/lib/crypto/decrypt-text";
import { logger } from "@/lib/log/logger";

// Decrypts a connector's stored settings. A value that cannot be read gives an empty object,
// so one bad row never breaks the whole list. The error text is not logged, since it may hold a key.
export function readConnectorConfig(connectorId: string, configEncrypted: string): Record<string, unknown> {
  try {
    const parsed: unknown = JSON.parse(decryptText(configEncrypted));
    return parsed !== null && typeof parsed === "object" && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : {};
  } catch {
    logger.warn("connector settings could not be read", { connectorId });
    return {};
  }
}
