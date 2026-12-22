// How far one level of clauses is moved in, in points. The number stands in that space.
export const NUMBER_STEP_PT = 36;
// Deeper clauses are not moved in any further, so there is always room for the text.
export const MAX_NUMBER_LEVEL = 6;
// The style of the number itself, so that the text beside it lines up. sanitize-template-html.ts lets exactly this through.
export const NUMBER_STYLE = "display:inline-block;min-width:" + NUMBER_STEP_PT + "pt;text-indent:0";
