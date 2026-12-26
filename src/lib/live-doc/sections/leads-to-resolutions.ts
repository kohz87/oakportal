import { blockText } from "@/lib/templates/block-text";
import type { SectionNode } from "@/lib/templates/sections/sectioned-doc-schema";
import { opensWithGreeting } from "./opens-with-greeting";

// Whether a section is a headline for resolutions by its own words: it speaks of resolving, and its name or last line leads on to something ("IT WAS RESOLVED THAT:", "The following resolutions were passed").
export function leadsToResolutions(node: SectionNode): boolean {
  const lines = (node.content ?? []).map((block) => blockText(block).trim()).filter(Boolean);
  const leadsOn = (text: string) => /(:|\b(that|follows|following|resolved|resolutions?|passed))[\s:;.,–—-]*$/i.test(text);
  return !opensWithGreeting(node) && /\bresol/i.test([node.attrs.title, ...lines].join("\n")) && [node.attrs.title, lines.at(-1) ?? ""].some(leadsOn);
}
