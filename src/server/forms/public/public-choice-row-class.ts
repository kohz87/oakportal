// The row class of a question: a choice question with its options on the right gets the inline class; a text question never does.
export function publicChoiceRowClass(field: { type: string; choice?: { inlineRight: boolean } }): string {
  const isChoice = field.type === "SINGLE_CHOICE" || field.type === "MULTIPLE_CHOICE";
  return isChoice && field.choice?.inlineRight === true ? "pub-row pub-row-inline" : "pub-row";
}
