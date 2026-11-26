// The settings the SharePoint client needs. driveId empty means the site's default document library.
export interface SharePointSettings {
  tenantId: string;
  clientId: string;
  clientSecret: string;
  siteId: string;
  driveId: string;
}
