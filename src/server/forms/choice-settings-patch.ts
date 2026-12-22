export interface ChoiceSettingsInput {
  layout?: "list" | "buttons" | "row";
  inlineRight?: boolean;
  minSelected?: number | null;
  allowCustom?: boolean;
}

// The four validation keys the choice display panel owns, in Oakcloud's names. A setting that is off removes its key (null), so
// the stored rules stay as short as Oakcloud writes them. Every other validation key is left to mergeFieldValidation.
export function choiceSettingsPatch(settings: ChoiceSettingsInput): Record<string, unknown> {
  return {
    choiceLayout: settings.layout === undefined ? undefined : settings.layout === "buttons" ? "chips" : settings.layout === "row" ? "row" : null,
    choiceInlineRight: settings.inlineRight === undefined ? undefined : settings.inlineRight ? true : null,
    minSelectedOptions: settings.minSelected === undefined ? undefined : settings.minSelected !== null && settings.minSelected >= 1 ? settings.minSelected : null,
    allowCustomOption: settings.allowCustom === undefined ? undefined : settings.allowCustom ? true : null,
  };
}
