import { describe, expect, it } from "vitest";
import { buildDocx } from "@/lib/templates/oak-doc/build-test-docx";
import { diffBlocks } from "./diff-blocks";
import { wordToBlocks } from "./word-to-blocks";

const p = (text: string, props = "") => "<w:p>" + (props ? "<w:pPr>" + props + "</w:pPr>" : "") + "<w:r><w:t>" + text + "</w:t></w:r></w:p>";
const texts = async (body: string, header?: string) => (await wordToBlocks(await buildDocx({ body, header }))).map((block) => [block.look, block.text]);

describe("wordToBlocks", () => {
  it("reads paragraphs, table rows and headers in order, with entities, tabs and line breaks", async () => {
    const body =
      p("ZZ &amp; Co", '<w:tabs><w:tab w:val="left"/></w:tabs>') +
      "<w:p><w:r><w:t>Name</w:t><w:tab/><w:t>Tan</w:t><w:br/><w:t>Director</w:t></w:r></w:p>" +
      "<w:tbl><w:tr><w:tc>" + p("Item") + "</w:tc><w:tc>" + p("One") + p("Two") + "</w:tc></w:tr></w:tbl>";
    expect(await texts(body, p("ZZ header"))).toEqual([["p", "ZZ & Co"], ["p", "Name Tan\nDirector"], ["row", "Item | One\nTwo"], ["p", "ZZ header"]]);
  });

  it("reads a control's text, a table in a cell once, and no tracked deletion", async () => {
    const inner = "<w:tbl><w:tr><w:tc>" + p("inner") + "</w:tc></w:tr></w:tbl>";
    const body =
      "<w:sdt><w:sdtContent>" + p("in a control") + "</w:sdtContent></w:sdt>" +
      "<w:p><w:del><w:r><w:delText>gone</w:delText></w:r></w:del><w:ins><w:r><w:t>new</w:t></w:r></w:ins></w:p>" +
      "<w:tbl><w:tr><w:tc>" + p("outer") + inner + "</w:tc></w:tr></w:tbl>";
    expect(await texts(body)).toEqual([["p", "in a control"], ["p", "new"], ["row", "outer\ninner"]]);
  });

  it("the same words cut into other runs are no change", async () => {
    const one = await wordToBlocks(await buildDocx({ body: p("The meeting is on Monday") }));
    const two = await wordToBlocks(await buildDocx({ body: "<w:p><w:r><w:t>The meeting </w:t></w:r><w:r><w:rPr><w:b/></w:rPr><w:t>is on Monday</w:t></w:r></w:p>" }));
    expect(diffBlocks(one, two).map((row) => row.kind)).toEqual(["same"]);
  });
});
