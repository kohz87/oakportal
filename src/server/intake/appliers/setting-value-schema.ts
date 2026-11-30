import type { z } from "zod";
import { workspaceFirmSchema, workspaceNameSchema } from "@/server/workspace-settings/schemas";
import type { SettingKey } from "./agency-field-keys";

// The rule a setting's value must pass: the same rule the settings screen applies, so an agent cannot save what a person could not.
export function settingValueSchema(key: SettingKey): z.ZodType {
  if (key === "workspace.name") return workspaceNameSchema.shape.name;
  if (key === "firm.address") return workspaceFirmSchema.shape.firmAddress;
  return workspaceFirmSchema.shape.firmUen;
}
