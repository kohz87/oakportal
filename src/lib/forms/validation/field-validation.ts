// The stored validation keys of a form field (FormField.validation), as Oakcloud names them, typed after reading. Each section
// reader returns one of these types; readFieldValidation joins them into one flat object. Types only, no values.
export type ChoiceLayout = "list" | "chips" | "row";
export type TooltipMode = "hover" | "inline";
export type FaqDefaultState = "collapsed" | "expanded" | "first_expanded";
export type NameCheckMode = "strict" | "advisory";

export interface ConditionalDateOffset {
  fieldKey: string;
  equals: string;
  offsetDays: number;
}

export interface TextRules {
  maxLength: number | null;
  minLength: number | null;
  min: number | null;
  max: number | null;
  equal: number | null;
  minFormula: string | null;
  maxFormula: string | null;
  equalFormula: string | null;
  startsWith: string | null;
  containsText: string | null;
  notContainsText: string | null;
  endsWith: string | null;
  pattern: string | null;
}

export interface DateRules {
  minDate: string | null;
  maxDate: string | null;
  minDateFieldKey: string | null;
  maxDateFieldKey: string | null;
  minDateOffsetDays: number;
  maxDateOffsetDays: number;
  minDateOffsetMonths: number;
  maxDateOffsetMonths: number;
  minDateOffsetDaysWhen: ConditionalDateOffset | null;
  maxDateOffsetDaysWhen: ConditionalDateOffset | null;
}

export interface UploadRules {
  maxFileSizeMb: number | null;
  allowMultipleFiles: boolean;
  allowedMimeTypes: string[];
  uploadFileNameTemplate: string | null;
}

export interface ChoiceRules {
  choiceInlineRight: boolean;
  choiceLayout: ChoiceLayout;
  minSelectedOptions: number | null;
  allowCustomOption: boolean;
  optionsFromRepeatFieldKey: string | null;
  optionsFromRepeatFieldIdKey: string | null;
  optionsFromRepeatKindKey: string | null;
  optionsFromRepeatRoleKeys: string[];
  nameCheckMode: NameCheckMode;
}

export interface TooltipRules {
  tooltipEnabled: boolean;
  tooltipMode: TooltipMode;
  tooltipInfoBackgroundColor: string | null;
  tooltipInfoPaddingTopPx: number;
  tooltipInfoPaddingRightPx: number;
  tooltipInfoPaddingBottomPx: number;
  tooltipInfoPaddingLeftPx: number;
}

export interface InfoRules {
  layoutBreakBefore: boolean;
  infoInlineCard: boolean;
  infoBareStyle: boolean;
  infoStopsProgress: boolean;
  infoShowInPdf: boolean;
  infoBackgroundColor: string | null;
  infoPaddingPx: number | null;
  infoPaddingTopPx: number | null;
  infoPaddingRightPx: number | null;
  infoPaddingBottomPx: number | null;
  infoPaddingLeftPx: number | null;
  faqDefaultState: FaqDefaultState;
  faqSearchEnabled: boolean;
  faqMainToggleEnabled: boolean;
  faqMainDefaultExpanded: boolean;
}

export interface RepeatRules {
  repeatMinItems: number;
  repeatMaxItems: number | null;
  repeatAddLabel: string;
  repeatItemLabel: string | null;
  repeatTotalFieldKey: string | null;
  repeatTotalLabel: string;
  repeatTotalSuffix: string;
  repeatTotalTarget: number | null;
  repeatCompactCards: boolean;
  repeatSummaryFieldKeys: string[];
}

export interface DefaultRules {
  defaultValue: string | null;
  defaultToday: boolean;
  alwaysDefaultToday: boolean;
  splitPhoneCountryCode: boolean;
  phoneDefaultCountryCode: string;
  timezoneDefault: string;
}

export type FieldValidation = TextRules &
  DateRules &
  UploadRules &
  ChoiceRules &
  TooltipRules &
  InfoRules &
  RepeatRules &
  DefaultRules;

export type FieldValidationKey = keyof FieldValidation;
