import { encryptText } from "@/lib/crypto/encrypt-text";
import { db } from "@/lib/db/client";

export const MADE_UP_SECRET = "made-up-client-secret-for-tests";

// A Microsoft 365 connector (stored type SHAREPOINT) with sign-in switched on or off. The secret is made up and never called.
export async function addSignInConnector(workspaceId: string, tenantId: string, clientId: string, signInEnabled: boolean = true, isDefault: boolean = false): Promise<string> {
  const connector = await db.connector.create({
    data: {
      workspaceId,
      type: "SHAREPOINT",
      name: "Microsoft 365 (made up)",
      provider: "microsoft365",
      status: "ENABLED",
      isDefault,
      configEncrypted: encryptText(JSON.stringify({ tenantId, clientId, clientSecret: MADE_UP_SECRET, signInEnabled })),
    },
  });
  return connector.id;
}
