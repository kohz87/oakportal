export type PresetSummary = { code: string; name: string; authority: string; plainRule: string;
  milestones: { key: string; expression: unknown; businessDayAdjustment: string; isActive: boolean }[];
};

// The authority of a rule, from its reviewed preset. Rules that are not presets have none set.
export function ruleAuthority(code: string, presets: readonly PresetSummary[]): string {
  return presets.find((preset) => preset.code === code)?.authority ?? "Not set";
}
