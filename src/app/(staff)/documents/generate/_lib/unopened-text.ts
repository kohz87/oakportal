import { countNoun } from "@/lib/labels/count-noun";
import type { DocumentView } from "./document-view";

// What is asked before documents go that were not on the screen as they are now.
export function unopenedText(views: readonly DocumentView["view"][]): string {
  const one = views.length === 1;
  return countNoun(views.length, "document") + (one ? " hasn’t" : " haven’t") + " been opened" + (views.every((view) => view === "new") ? "" : " as " + (one ? "it is" : "they are") + " now") + ". Send " + (one ? "it" : "them") + " all the same?";
}
