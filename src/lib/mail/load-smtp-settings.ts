import type { Ctx } from "@/lib/ctx/types";
import { decryptText } from "@/lib/crypto/decrypt-text";
import { getScopedDb } from "@/lib/db/scoped";
import { AppError } from "@/lib/errors";
import { smtpConfigSchema, type SmtpSettings } from "./smtp-config-schema";

// Loads the workspace's default SMTP connector and decrypts its settings.
export async function loadSmtpSettings(ctx: Ctx): Promise<SmtpSettings> {
  const connector = await getScopedDb(ctx).connector.findFirst({
    where: { type: "SMTP", isDefault: true, status: "ENABLED" },
  });
  if (!connector) {
    throw new AppError("SMTP is not set up yet. Add it in Setup › Connectors.", "SMTP_NOT_SET_UP", 422);
  }
  const parsed = smtpConfigSchema.safeParse(JSON.parse(decryptText(connector.configEncrypted)));
  if (!parsed.success) {
    throw new AppError("SMTP settings are incomplete. Check them in Setup › Connectors.", "SMTP_INVALID", 422);
  }
  return parsed.data;
}
