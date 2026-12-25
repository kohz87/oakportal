import type { ResolutionList } from "./resolution-list-schema";
import { readResolutionPreset } from "./read-resolution-preset";
import { resolutionsFromText } from "./resolutions-from-text";

// The resolutions a document starts with: the list somebody made for it, else the "##" text given for it (a draft from before the list, an agent, an automation), else its
// template's own.
export function startResolutions(input: { own?: ResolutionList; text?: string; preset: unknown }): ResolutionList {
  if (input.own) return { ...input.own, subject: input.own.subject.trim() };
  return resolutionsFromText(input.text ?? "") ?? readResolutionPreset(input.preset) ?? { subject: "", items: [] };
}
