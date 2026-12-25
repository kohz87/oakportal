import { spawnSync } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { deflateSync, crc32 } from "node:zlib";
import fc from "fast-check";
import JSZip from "jszip";
import { describe, expect, it } from "vitest";
import { handMadeWordFile } from "../../../tests/helpers/hand-made-word-file";
import { richWordFile } from "../../../tests/helpers/rich-word-file";
import { convertDocxToPdf } from "./convert-docx-to-pdf";
import { runSoffice } from "./run-soffice";
import { safeWordCopy } from "./safe-word-copy";

const TYPES = "http://schemas.openxmlformats.org/officeDocument/2006/relationships/";
const rel = (type: string, target: string, external = false) => `<Relationship Id="x1" Type="${TYPES}${type}" Target="${target}"${external ? ' TargetMode="External"' : ""}/>`;
const EMBEDDED = /web page or another file embedded/;
const chunk = '<w:altChunk r:id="x1"/>';
const relsOf = async (docx: Uint8Array) => (await JSZip.loadAsync(await safeWordCopy(docx))).file("word/_rels/document.xml.rels")!.async("string");

// A plain red picture 37 dots wide, a width nothing else in these files has.
function redPicture(): Buffer {
  const part = (type: string, data: Buffer) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const [size, sum] = [Buffer.alloc(4), Buffer.alloc(4)];
    size.writeUInt32BE(data.length);
    sum.writeUInt32BE(crc32(body));
    return Buffer.concat([size, body, sum]);
  };
  const head = Buffer.from([0, 0, 0, 37, 0, 0, 0, 41, 8, 2, 0, 0, 0]);
  const row = Buffer.from([0, ...Array.from({ length: 37 }, () => [255, 0, 0]).flat()]);
  return Buffer.concat([Buffer.from("89504e470d0a1a0a", "hex"), part("IHDR", head), part("IDAT", deflateSync(Buffer.concat(Array(41).fill(row)))), part("IEND", Buffer.alloc(0))]);
}

describe("safeWordCopy", () => {
  it("refuses a page embedded in the text, in any part, however it is written", async () => {
    const text = (await (await JSZip.loadAsync(await handMadeWordFile({ body: chunk }))).file("word/document.xml")!.async("string"));
    const files: Record<string, Parameters<typeof handMadeWordFile>[0]> = {
      "in the document": { body: chunk, rels: rel("aFChunk", "a.html") },
      "called a picture": { body: chunk, rels: rel("image", "a.html") },
      "only the relationship": { rels: rel("aFChunk", "a.html") },
      "a relationship with a coded letter": { rels: rel("aFChun&#107;", "a.html") },
      "with another prefix": { body: '<q:altChunk xmlns:q="http://purl.oclc.org/ooxml/wordprocessingml/main" r:id="x1"></q:altChunk>' },
      "in a header": { parts: { "word/header1.xml": "<w:hdr>" + chunk + "</w:hdr>" } },
      "in the footnotes": { parts: { "word/footnotes.xml": "<w:footnotes><w:footnote>" + chunk + "</w:footnote></w:footnotes>" } },
      "in UTF-16": { parts: { "word/document.xml": Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(text, "utf16le")]) } },
    };
    for (const [name, file] of Object.entries(files)) await expect(safeWordCopy(await handMadeWordFile(file)), name).rejects.toThrow(EMBEDDED);
  });

  it("refuses a part in an encoding that can hide its tags", async () => {
    const hidden = '<?xml version="1.0" encoding="UTF-7"?><w:document>+ADw-w:altChunk r:id="x1"/></w:document>';
    await expect(safeWordCopy(await handMadeWordFile({ parts: { "word/document.xml": hidden } }))).rejects.toThrow("cannot be read safely");
  });

  it("refuses something that is not a Word file", async () => {
    await expect(safeWordCopy(new TextEncoder().encode("nope"))).rejects.toThrow("not a Word document");
    await expect(safeWordCopy(await new JSZip().file("a.txt", "a").generateAsync({ type: "uint8array" }))).rejects.toThrow("not a Word document");
  });

  it("refuses a file that says or looks like it is an OpenDocument text, or does not say what it is", async () => {
    const odt = '<office:document-content xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0"><office:body><office:text/></office:body></office:document-content>';
    for (const parts of [{ "content.xml": odt }, { mimetype: "application/vnd.oasis.opendocument.text" }] as Record<string, string>[]) {
      await expect(safeWordCopy(await handMadeWordFile({ parts }))).rejects.toThrow("not a Word document");
    }
    const zip = await JSZip.loadAsync(await handMadeWordFile({}));
    zip.remove("[Content_Types].xml");
    await expect(safeWordCopy(await zip.generateAsync({ type: "uint8array" }))).rejects.toThrow("not a Word document");
  });

  it("keeps web links and the inside parts Word makes, and drops everything else", async () => {
    for (const kept of [rel("hyperlink", "https://example.com/?a=1&amp;b=2", true), rel("image", "media/i.png"), rel("header", "header1.xml"), rel("font", "fonts/f.odttf"), rel("package", "embeddings/a.xlsx")]) {
      expect(await relsOf(await handMadeWordFile({ rels: kept }))).toContain(kept);
      expect(await relsOf(await handMadeWordFile({ rels: kept.replace(/"/g, "'") }))).toContain(kept);
    }
    const dropped = [rel("image", "http://evil.example/p.png", true), rel("image", "file:///etc/p.png"), rel("image", "//evil.example/p.png"), rel("attachedTemplate", "file:///t.dotm", true), rel("frame", "a.html"), rel("subDocument", "b.docx"), rel("header", "header1.html"), rel("vbaProject", "vbaProject.bin"),
      rel("image", "http://evil.example/p.png", true).replace("External", "Ext&#101;rnal"), rel("image", "http://evil.example/p.png", true).replace("<Relationship ", '<p:Relationship xmlns:p="http://schemas.openxmlformats.org/package/2006/relationships" ')];
    for (const one of dropped) expect(await relsOf(await handMadeWordFile({ rels: one })), one).not.toContain("<Relationship ");
  });

  it("lets nothing through but web links and named inside parts, for any relationship", async () => {
    const type = fc.oneof(fc.constantFrom("image", "header", "hyperlink", "frame", "package", "mystery"), fc.stringMatching(/^[a-zA-Z-]{1,12}$/).filter((name) => !/^afchunk$/i.test(name)));
    const target = fc.oneof(fc.constantFrom("header1.xml", "media/i.png", "file:///etc/p", "HTTP://x/y", "\\\\host\\p", "//h/p"), fc.string({ maxLength: 12 }));
    const escape = (value: string) => value.replace(/[&<>"'\s]/g, (letter) => "&#" + letter.charCodeAt(0) + ";").replace(/[\x00-\x1f]/g, "");
    await fc.assert(
      fc.asyncProperty(type, target, fc.boolean(), async (kind, where, external) => {
        const out = await relsOf(await handMadeWordFile({ rels: rel(kind, escape(where), external) }));
        if (!out.includes("<Relationship ")) return;
        if (kind === "hyperlink") return;
        expect(out).not.toContain("TargetMode");
        expect(out).not.toMatch(/Target="([a-z][a-z0-9+.-]*:|\/\/|\\)/i);
        expect(["frame", "mystery"]).not.toContain(kind);
      }),
      { numRuns: 200, seed: 20261225 },
    );
  });
});

const hasSoffice = spawnSync("soffice", ["--version"]).status === 0;
const hasPicture = (pdf: Uint8Array) => /\/Width 37\b/.test(Buffer.from(pdf).toString("latin1"));

// The Word file as it is, given to LibreOffice.
async function plainRun(docx: Uint8Array): Promise<Uint8Array> {
  const folder = await mkdtemp(join(tmpdir(), "plain-soffice-"));
  try {
    await writeFile(join(folder, "document.docx"), docx);
    await runSoffice("soffice", ["--headless", "--norestore", "-env:UserInstallation=" + pathToFileURL(join(folder, "profile")).href, "--convert-to", "pdf", "--outdir", folder, join(folder, "document.docx")], { timeoutMs: 60_000, cwd: folder });
    return await readFile(join(folder, "document.pdf"));
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
}

describe.skipIf(!hasSoffice)("with the real LibreOffice", () => {
  it("a picture on the server's disk cannot come into the PDF through an embedded page", async () => {
    const folder = await mkdtemp(join(tmpdir(), "own-picture-"));
    try {
      await writeFile(join(folder, "red.png"), redPicture());
      const page = '<html><body><img src="' + pathToFileURL(join(folder, "red.png")).href + '"></body></html>';
      const file = await handMadeWordFile({ body: chunk, rels: rel("image", "a.html"), parts: { "word/a.html": page } });
      // This is what LibreOffice does with the file when nobody checks it.
      expect(hasPicture(await plainRun(file))).toBe(true);
      await expect(convertDocxToPdf(file)).rejects.toThrow(EMBEDDED);
    } finally {
      await rm(folder, { recursive: true, force: true });
    }
  }, 60_000);

  it("a real Word file with pictures, header, footer, footnote, chart and embedded font prints the same as before", async () => {
    const file = await richWordFile(redPicture());
    const made = await convertDocxToPdf(file);
    if (made.kind !== "pdf") throw new Error("LibreOffice is not on this computer.");
    // All but the time of making and the ids drawn from it.
    const lasting = (pdf: Uint8Array) => Buffer.from(pdf).toString("latin1").replace(/D:\d{14}[^)]*/g, "").replace(/\d{4}-\d\d-\d\dT[\d:.+Z-]+/g, "").replace(/\/ID\s*\[[\s\S]*?\]/g, "").replace(/\/DocChecksum\s*\/\w+/g, "").replace(/uuid:[\w-]+/g, "");
    expect(lasting(made.bytes) === lasting(await plainRun(file))).toBe(true);
    expect(hasPicture(made.bytes)).toBe(true);
    expect(Buffer.from(made.bytes).toString("latin1")).toContain("+Caladea-Regular");
  }, 60_000);
});
