import { db } from "@/lib/db/client";
import { encryptText } from "@/lib/crypto/encrypt-text";

export const SHAREPOINT_VALUES = {
  tenantId: "tenant-1",
  clientId: "client-app-1",
  clientSecret: "made-up-secret-not-real",
  siteId: "firm.sharepoint.example,site-guid,web-guid",
  driveId: "",
  sharePointEnabled: true,
  mailbox: "",
  sendMail: false,
  syncMail: false,
  calendarEnabled: false,
  signInEnabled: false,
  lookbackDays: 30,
  calendarName: "Oakportal deadlines",
};

// The workspace's Microsoft 365 connector (stored type SHAREPOINT), enabled and the default, with made-up settings, the site set and SharePoint switched on.
export async function makeSharePointConnector(workspaceId: string, values: Partial<typeof SHAREPOINT_VALUES> & { clientsFolder?: string } = {}) {
  return db.connector.create({
    data: {
      workspaceId,
      type: "SHAREPOINT",
      name: "Microsoft 365",
      provider: "microsoft-graph",
      isDefault: true,
      status: "ENABLED",
      configEncrypted: encryptText(JSON.stringify({ ...SHAREPOINT_VALUES, ...values })),
    },
  });
}
