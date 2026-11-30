import type { Ctx } from "@/lib/ctx/types";
import { getWorkspaceFirm } from "@/lib/workspace/get-workspace-firm";
import { updateWorkspaceFirm } from "@/server/workspace-settings/update-workspace-firm";
import { updateWorkspaceName } from "@/server/workspace-settings/update-workspace-name";
import type { SettingKey } from "./agency-field-keys";

// Saves one setting through its settings service, as the approving person. The firm address and UEN are saved together by that
// service, so the other one is read first and passed back unchanged.
export async function writeWorkspaceSetting(ctx: Ctx, key: SettingKey, value: string): Promise<void> {
  if (key === "workspace.name") {
    await updateWorkspaceName(ctx, { name: value });
    return;
  }
  const firm = await getWorkspaceFirm(ctx.workspaceId);
  if (key === "firm.address") {
    await updateWorkspaceFirm(ctx, { firmAddress: value, firmUen: firm.uen ?? "" });
  } else {
    await updateWorkspaceFirm(ctx, { firmAddress: firm.address ?? "", firmUen: value });
  }
}
