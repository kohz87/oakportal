/** What is about to change in this workspace's Microsoft 365 connectors. */
export type SignInChange =
  | { kind: "save"; connectorId: string | null; configEncrypted: string }
  | { kind: "enable" | "disable" | "default"; connectorId: string };

export type SignInRow = { id: string; workspaceId: string; isDefault: boolean; status: string; configEncrypted: string };

// The workspace's Microsoft 365 connectors as they will be once the change is made (nothing is written): a saved connector gets its new settings, a new one
// is added enabled, switching on or off changes the status (off also clears the default), and making default clears the flag on the others.
export function applySignInChange(rows: SignInRow[], change: SignInChange, workspaceId: string): SignInRow[] {
  if (change.kind === "save") {
    if (change.connectorId === null) return [...rows, { id: "new", workspaceId, isDefault: false, status: "ENABLED", configEncrypted: change.configEncrypted }];
    return rows.map((row) => (row.id === change.connectorId ? { ...row, configEncrypted: change.configEncrypted } : row));
  }
  if (change.kind === "default") return rows.map((row) => ({ ...row, isDefault: row.id === change.connectorId }));
  if (change.kind === "disable") return rows.map((row) => (row.id === change.connectorId ? { ...row, status: "DISABLED", isDefault: false } : row));
  return rows.map((row) => (row.id === change.connectorId ? { ...row, status: "ENABLED" } : row));
}
