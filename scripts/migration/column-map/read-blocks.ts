export interface SchemaBlock {
  kind: "model" | "enum";
  name: string;
  lines: string[];
}

// Splits a Prisma schema into its model and enum blocks. Comments are dropped; other blocks (generator, datasource) are ignored.
export function readBlocks(text: string): SchemaBlock[] {
  const blocks: SchemaBlock[] = [];
  let current: SchemaBlock | null = null;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/\/\/.*$/, "").trim();
    if (line === "") continue;
    if (current === null) {
      const head = /^(model|enum)\s+([A-Za-z0-9_]+)\s*\{$/.exec(line);
      if (head) current = { kind: head[1] as "model" | "enum", name: head[2], lines: [] };
      else if (/\{$/.test(line)) current = { kind: "model", name: "", lines: [] };
      continue;
    }
    if (line === "}") {
      if (current.name !== "") blocks.push(current);
      current = null;
    } else current.lines.push(line);
  }
  return blocks;
}
