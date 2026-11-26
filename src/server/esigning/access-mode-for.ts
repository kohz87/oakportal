import type { EsigningRecipientAccessMode } from "@/generated/prisma/enums";

// The access mode a signer gets. A one-time code is independent of how the link reaches them.
export function accessModeFor(deliveryMethod: string, requiresAccessCode: boolean): EsigningRecipientAccessMode {
  if (requiresAccessCode) return "EMAIL_WITH_CODE";
  return deliveryMethod === "EMAIL" ? "EMAIL_LINK" : "MANUAL_LINK";
}
