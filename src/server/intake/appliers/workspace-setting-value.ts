import { getWorkspaceFirm } from "@/lib/workspace/get-workspace-firm";
import type { SettingKey } from "./agency-field-keys";

// The value on file for one setting, as text ("" when blank). The proposal stores it as "from", and the approval refuses if it has moved.
// Read through getWorkspaceFirm rather than getWorkspaceSettings, so a creator who may update the settings but not read them can still propose.
export async function readWorkspaceSettingValue(workspaceId: string, key: SettingKey): Promise<string> {
  const firm = await getWorkspaceFirm(workspaceId);
  if (key === "workspace.name") return firm.name;
  if (key === "firm.address") return firm.address ?? "";
  return firm.uen ?? "";
}
