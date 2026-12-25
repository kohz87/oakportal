import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";

const SRC = join(__dirname, "../src");

// The query options of every read of the officers table: the text from the call to the bracket that closes it.
function officerReads(text: string): string[] {
  return [...text.matchAll(/companyOfficer\.(?:findMany|findFirst|findFirstOrThrow|count|groupBy)\(/g)].map((match) => {
    let at = match.index + match[0].length;
    for (let depth = 1; depth > 0 && at < text.length; at++) depth += text[at] === "(" ? 1 : text[at] === ")" ? -1 : 0;
    // What a query picks to look at is not what it chooses rows by.
    return text.slice(match.index, at).replace(/select: \{[^{}]*\}/g, "");
  });
}

it("no query decides who is in office from the stored flag alone: they all use inOfficeWhere", () => {
  const reads = readdirSync(SRC, { recursive: true, encoding: "utf8" })
    .filter((file) => /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file) && !file.startsWith("generated"))
    .flatMap((file) => officerReads(readFileSync(join(SRC, file), "utf8")).map((read) => ({ file, read })));
  expect(reads.length).toBeGreaterThan(15);
  expect(reads.filter(({ read }) => /isCurrent: (?:true|false)|where: current\b/.test(read)).map(({ file }) => file)).toEqual([]);
});
