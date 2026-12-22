import { ANSWER_SOURCE_PREFIX, CONST_SOURCE_PREFIX, TODAY_SOURCE, type PlaceholderSource } from "./placeholder-source";

// The stored text of a placeholder source. The inverse of parsePlaceholderSource.
export function placeholderSourceText(source: PlaceholderSource): string {
  if (source.kind === "answer") return ANSWER_SOURCE_PREFIX + source.key;
  if (source.kind === "const") return CONST_SOURCE_PREFIX + source.text;
  return TODAY_SOURCE;
}
