import { ID_NUMBER_MESSAGE, type IdNumberReason } from "@/server/forms/id-number-messages";
import { isClearedSlot } from "@/server/forms/repeat/is-cleared-slot";

// The words for why a draft's refused ID number was refused, or null when it holds none (nothing refused, or a marker kept before
// reasons were). Only the two fixed messages can come back, never anything stored.
export function clearedIdMessage(held: unknown): string | null {
  const reason = isClearedSlot(held) ? (held as { reason?: unknown }).reason : undefined;
  return typeof reason === "string" && Object.hasOwn(ID_NUMBER_MESSAGE, reason) ? ID_NUMBER_MESSAGE[reason as IdNumberReason] : null;
}
