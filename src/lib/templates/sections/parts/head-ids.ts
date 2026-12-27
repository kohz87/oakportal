import type { SectionAttrs } from "../oak-node-schemas";

// Which section of the list each section belongs to, by id: itself, or the one whose heading stands above it (partOf). One whose heading is not here, or is itself a part, stands on its own, so that
// nothing ever goes under a heading that is not its own.
export function headIds(sections: readonly Pick<SectionAttrs, "id" | "partOf">[]): Map<string, string> {
  const heads = new Set(sections.flatMap(({ id, partOf }) => (partOf ? [] : [id])));
  return new Map(sections.map(({ id, partOf }) => [id, partOf && heads.has(partOf) ? partOf : id]));
}
