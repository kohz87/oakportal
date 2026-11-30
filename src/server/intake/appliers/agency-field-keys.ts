// Field keys of the delete, workspace setting and backup proposals. Each area prefix is in isAgentWriteField, so none of these
// fields can be accepted in bulk; a person presses Accept on each one.
export const DELETE_RECORD_KEY = "delete.record";
export const DELETE_REASON_KEY = "delete.reason";
export const SETTING_KEY_PREFIX = "setting.";
export const BACKUP_START_KEY = "backup.start";
// Audit action written after an approved backup starts. A repeat apply of the same proposal finds it and does nothing.
export const BACKUP_STARTED_ACTION = "INTAKE_BACKUP_STARTED";

// The only settings an agent may propose. Anything else (SMTP, MCP switches, tokens, backup password or schedule, roles, sign-in
// settings) has no entry here, so it cannot be proposed and a forged row for it is refused.
export const SETTING_KEYS = ["workspace.name", "firm.address", "firm.uen"] as const;
export type SettingKey = (typeof SETTING_KEYS)[number];

export const SETTING_LABELS: Record<SettingKey, string> = {
  "workspace.name": "Firm name",
  "firm.address": "Firm address",
  "firm.uen": "Firm UEN",
};
