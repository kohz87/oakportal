import { Parser } from "htmlparser2";
import { ValidationError } from "@/lib/errors";
import { decodeXmlText } from "./decode-xml-text";

export type WordRelationship = { id: string; type: string; fullType: string; target: string; external: boolean };

// A .rels part is a list, two elements deep.
const MAX_DEPTH = 10;

// The relationships in one .rels part of a Word file, whatever quotes, prefixes or character codes they are written with. `type` is the
// last word of the type's address ("image", "header"), `fullType` the whole address. Read tag by tag, with no tree, so a huge part takes seconds at most.
export function readRelationships(xml: string): WordRelationship[] {
  const found: WordRelationship[] = [];
  let depth = 0;
  const parser = new Parser(
    {
      onopentag(name, attribs) {
        depth += 1;
        if (depth > MAX_DEPTH) throw new ValidationError("This Word file is too complex to read.");
        if (name.split(":").pop() !== "Relationship") return;
        const read = (attribute: string) => decodeXmlText(attribs[attribute] ?? "").trim();
        const fullType = read("Type");
        found.push({ id: read("Id"), type: fullType.split("/").pop()!, fullType, target: read("Target"), external: read("TargetMode").toLowerCase() === "external" });
      },
      onclosetag() {
        depth -= 1;
      },
    },
    { xmlMode: true, decodeEntities: false },
  );
  parser.write(xml);
  parser.end();
  return found;
}
