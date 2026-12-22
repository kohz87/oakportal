// The row class of a question: a choice question with its options on the right gets the inline class; a text question never does.
// A narrow question (25% or 33% of the line) stacks like any other: beside the choices its label would be a sliver.
export function publicChoiceRowClass(field: { type: string; layoutWidth?: number; choice?: { inlineRight: boolean } }): string {
  const isChoice = field.type === "SINGLE_CHOICE" || field.type === "MULTIPLE_CHOICE";
  const narrow = field.layoutWidth === 25 || field.layoutWidth === 33;
  return isChoice && !narrow && field.choice?.inlineRight === true ? "pub-row pub-row-inline" : "pub-row";
}
