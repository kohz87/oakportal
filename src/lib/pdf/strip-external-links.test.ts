import JSZip from "jszip";
import { describe, expect, it } from "vitest";
import { stripExternalLinks } from "./strip-external-links";

const RELS = '<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
  + '<Relationship Id="r1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="http://evil.example/p.png" TargetMode="External"/>'
  + '<Relationship Id="r2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="https://example.com" TargetMode="External"/>'
  + '<Relationship Id="r3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>';

async function make(rels: string): Promise<Uint8Array> {
  const zip = new JSZip();
  zip.file("word/document.xml", '<?xml version="1.0"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body/></w:document>');
  zip.file("word/_rels/document.xml.rels", rels);
  return zip.generateAsync({ type: "uint8array" });
}

describe("stripExternalLinks", () => {
  it("removes outside picture links, keeps web links and inside parts", async () => {
    const out = await (await JSZip.loadAsync(await stripExternalLinks(await make(RELS)))).file("word/_rels/document.xml.rels")!.async("string");
    expect(out).not.toContain("evil.example");
    expect(out).toContain("https://example.com");
    expect(out).toContain("styles.xml");
  });
  it("also removes links written with single quotes, and still keeps a single-quoted web link", async () => {
    const rels = RELS.replace(/"/g, "'").replace("<?xml version='1.0'?>", '<?xml version="1.0"?>');
    const out = await (await JSZip.loadAsync(await stripExternalLinks(await make(rels)))).file("word/_rels/document.xml.rels")!.async("string");
    expect(out).not.toContain("evil.example");
    expect(out).toContain("https://example.com");
  });
  it("returns the same bytes when there is nothing to remove", async () => {
    const bytes = await make(RELS.replace(/<Relationship Id="r1"[^>]*\/>/, ""));
    expect(await stripExternalLinks(bytes)).toBe(bytes);
  });
  it("returns something that is not a Word file unchanged", async () => {
    const bytes = new TextEncoder().encode("nope");
    expect(await stripExternalLinks(bytes)).toBe(bytes);
  });
});
