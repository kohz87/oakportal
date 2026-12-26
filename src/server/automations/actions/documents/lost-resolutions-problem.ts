import { noResolutionPlaceText } from "@/lib/templates/resolutions/no-resolution-place-text";
import { RESOLUTIONS_TEXT_KEY } from "@/lib/templates/resolutions/resolutions-text-key";
import type { TemplateNeeds } from "./read-template-needs";

// Why a step may not run with the resolutions it gives: a template of it has no place for them. Null when it gives none. Asked before what no template asks for is left out of the settings.
export function lostResolutionsProblem(needs: readonly TemplateNeeds[], values: Readonly<Record<string, string>>): string | null {
  if (!values[RESOLUTIONS_TEXT_KEY]?.trim()) return null;
  const lost = needs.find((template) => template.found && !template.keys.includes(RESOLUTIONS_TEXT_KEY));
  return lost ? noResolutionPlaceText(lost.name) : null;
}
