import { AI_MAKE_DEFAULT_HINT, AI_NEEDS_DEFAULT_CLAUSE } from "@/lib/ai/ai-needs-default-text";

export interface AutoPlaceAboutInput {
  /** An AI connector is set up, so the page text is sent to it. */
  aiOn: boolean;
  /** Several AI connectors are switched on and none is the default, so the standard placement is used until one is chosen. */
  aiNeedsDefault?: boolean;
  /** The person may open Setup, so the line says where; otherwise it says to ask an administrator. */
  canSetUpConnectors?: boolean;
}

// How the signature fields are placed, said before it happens: beside the button, and on step 2 when going on places them.
export function autoPlaceAbout({ aiOn, aiNeedsDefault = false, canSetUpConnectors = false }: AutoPlaceAboutInput): string {
  if (aiOn) return "Uses your AI connector: sends page text and signer names";
  if (aiNeedsDefault) return AI_NEEDS_DEFAULT_CLAUSE + ", so the standard placement is used. " + (canSetUpConnectors ? AI_MAKE_DEFAULT_HINT.slice(0, -1) : "Ask an administrator to choose the default");
  return "No AI connector is set up, so the standard placement is used";
}
