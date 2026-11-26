// The settings of a stage that are not its checklist or branches. The builder keeps them when it saves the stage.
export function keptSettingsOf(config: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(config).filter(([key]) => key !== "checklistItems" && key !== "branches"));
}
