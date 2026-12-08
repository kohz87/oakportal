// The name the connector was saved under before it was called Microsoft 365. Rows keep it in the database; it is shown as the new name.
const LEGACY_SHAREPOINT_NAME = "Microsoft Graph (SharePoint)";

// The name the screen and the audit log show for a connector row.
export function connectorDisplayName(name: string): string {
  return name === LEGACY_SHAREPOINT_NAME ? "Microsoft 365" : name;
}
