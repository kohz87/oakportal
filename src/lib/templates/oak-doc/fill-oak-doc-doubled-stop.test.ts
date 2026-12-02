import { describe, expect, it } from "vitest";
import { buildDocx } from "./build-test-docx";
import { fillOakDoc } from "./fill-oak-doc";
import { readPart } from "./read-test-docx-part";

const field = (tag: string) =>
  '<w:sdt><w:sdtPr><w:alias w:val="Field"/><w:tag w:val="' + tag + '"/><w:id w:val="7001"/></w:sdtPr><w:sdtContent><w:r><w:t>{{' + tag + "}}</w:t></w:r></w:sdtContent></w:sdt>";
const run = (value: string) => '<w:r><w:t xml:space="preserve">' + value + "</w:t></w:r>";
const fill = async (value: string, after: string) => {
  const bytes = await buildDocx({ body: "<w:p>" + run("Held at ") + field("custom.venue") + run(after) + "</w:p>" });
  const result = await fillOakDoc(bytes, { values: { "custom.venue": value }, dates: {}, items: {} });
  return readPart(result.bytes, "word/document.xml");
};

describe("a value ending in a full stop before the sentence's own stop", () => {
  it("prints one full stop in a Word template", async () => {
    const xml = await fill("Room 4.", ".");
    expect(xml).toContain("<w:t>Room 4</w:t>");
    expect(xml).not.toContain("Room 4.");
  });
  it("keeps the value's full stop when the sentence goes on", async () => {
    expect(await fill("Room 4.", " and then")).toContain("Room 4.");
  });
});
