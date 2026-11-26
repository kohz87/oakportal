export type SimpleExpressionKind = "DAY_OF_MONTH" | "FIXED_DATE_IN_ASSESSMENT_YEAR" | "ADD_CALENDAR_DAYS" | "ADD_MONTHS_MONTH_END";

export type SimpleSource = "financialYearEnd" | "accountsDueDate" | "incorporationDate" | "CYCLE_START" | "CYCLE_END";

// Text as typed. Only the fields the chosen kind uses are read.
export type SimpleExpressionDraft = {
  kind: SimpleExpressionKind;
  day: string;
  month: string;
  source: SimpleSource;
  amount: string;
};

export const SIMPLE_KIND_OPTIONS: readonly { value: SimpleExpressionKind; label: string }[] = [
  { value: "DAY_OF_MONTH", label: "On a day of the month" },
  { value: "FIXED_DATE_IN_ASSESSMENT_YEAR", label: "Fixed date in the year of assessment" },
  { value: "ADD_CALENDAR_DAYS", label: "A number of days after a date" },
  { value: "ADD_MONTHS_MONTH_END", label: "A number of months after a date" },
];

export const SIMPLE_SOURCE_OPTIONS: readonly { value: SimpleSource; label: string }[] = [
  { value: "financialYearEnd", label: "Financial year end" },
  { value: "accountsDueDate", label: "Accounts due date" },
  { value: "incorporationDate", label: "Incorporation date" },
  { value: "CYCLE_START", label: "Cycle start" },
  { value: "CYCLE_END", label: "Cycle end" },
];

export const DEFAULT_SIMPLE_EXPRESSION: SimpleExpressionDraft = {
  kind: "DAY_OF_MONTH",
  day: "1",
  month: "1",
  source: "financialYearEnd",
  amount: "0",
};
