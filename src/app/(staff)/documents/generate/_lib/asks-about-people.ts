import type { WizardTemplate } from "./wizard-types";

// True for a template that may list people someone chooses: a Word template (its file says which) and one with a section repeated for people.
export function asksAboutPeople({ wordTemplate, sections = [] }: Pick<WizardTemplate, "wordTemplate" | "sections">): boolean {
  return wordTemplate === true || sections.some(({ attrs }) => attrs.repeat !== null && attrs.repeat !== "resolutions");
}
