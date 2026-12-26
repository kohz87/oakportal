import type { LiveDocument } from "@/lib/live-doc/live-document";
import { addLiveSections } from "@/lib/live-doc/sections/add-live-sections";
import type { OpenedDocument } from "./setup-types";

// A document as the page holds it, with its sections that cannot be put in now (aside) in their place among the others (order), as it is kept.
export function withAside({ live, aside }: Pick<OpenedDocument, "live" | "aside">, order: readonly string[]): LiveDocument {
  return aside.reduce((whole, piece) => addLiveSections(whole, piece, order), live);
}
