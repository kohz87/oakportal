// The stored rules of a question that decide how its answer is worded or laid out: what an entry is called, where a dropdown takes its names
// from, and whether an information block is printed. Every other rule only matters while the form is being filled in.
export const WORDING_RULE_KEYS = ["repeatItemLabel", "optionsFromRepeatFieldKey", "optionsFromRepeatFieldIdKey", "infoShowInPdf"] as const;
