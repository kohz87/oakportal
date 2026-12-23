import type { DocumentSeal } from "./document-seal";

// The one comparison of what somebody saw with what is there now: the labels of the parts that are different, each once. None when nothing is.
export function sealDifferences(seen: DocumentSeal, now: DocumentSeal): string[] {
  const different = [...new Set([...Object.keys(now), ...Object.keys(seen)])].filter((part) => {
    const [a, b] = [Object.hasOwn(seen, part) ? seen[part]!.mark : undefined, Object.hasOwn(now, part) ? now[part]!.mark : undefined];
    return a !== b && a !== null && b !== null;
  });
  return [...new Set(different.map((part) => (now[part] ?? seen[part]!).label))];
}
