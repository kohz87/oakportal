import { decodeXmlPart } from "./decode-xml-part";
import { readRelationships } from "./read-relationships";

const EMBEDDED = /<(?:[^\s<>/:]+:)?altChunk[\s/>]/;

// Whether one XML part of a Word file has another page embedded in its text (an altChunk element), or is a relationships part that names one. The element
// is looked for in the text as decoded and in the plain bytes, so an encoding read in two ways hides nothing. Throws for a part that cannot be read safely.
export function holdsEmbeddedPage(name: string, bytes: Uint8Array): boolean {
  const text = decodeXmlPart(bytes);
  if (EMBEDDED.test(text) || EMBEDDED.test(new TextDecoder().decode(bytes))) return true;
  return /\.rels$/i.test(name) && readRelationships(text).some((relationship) => relationship.type.toLowerCase() === "afchunk");
}
