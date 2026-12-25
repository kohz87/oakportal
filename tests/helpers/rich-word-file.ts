import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import JSZip from "jszip";

const NS = ["office:office", "text:text", "style:style", "draw:drawing", "table:table", "svg:svg-compatible", "fo:xsl-fo-compatible", "chart:chart"]
  .map((pair) => pair.split(":")).map(([prefix, name]) => `xmlns:${prefix}="urn:oasis:names:tc:opendocument:xmlns:${name}:1.0"`).join(" ");
const GUID = "{0A1B2C3D-4E5F-4A6B-8C7D-0123456789AB}";

// A Word file as an office program writes it: LibreOffice makes it, with a header, a footer, a footnote, a web link, pictures and a chart; then the
// Caladea font of the app is embedded in it the way Word does (its first 32 bytes mixed with a key).
export async function richWordFile(picture: Uint8Array): Promise<Uint8Array> {
  function flatDocument(picture: string): string {
    const cell = (type: string, value: string) => `<table:table-cell office:value-type="${type}"${type === "float" ? ` office:value="${value}"` : ""}><text:p>${value}</text:p></table:table-cell>`;
    const rows = [["A", "3"], ["B", "7"], ["C", "5"]].map(([name, value]) => `<table:table-row>${cell("string", name!)}${cell("float", value!)}</table:table-row>`).join("");
    const chart = `<office:document ${NS} office:mimetype="application/vnd.oasis.opendocument.chart" office:version="1.3"><office:body><office:chart><chart:chart svg:width="8cm" svg:height="6cm" chart:class="chart:bar"><chart:plot-area><chart:axis chart:dimension="x"/><chart:axis chart:dimension="y"/><chart:series chart:values-cell-range-address="local-table.B2:B4"><chart:data-point chart:repeated="3"/></chart:series></chart:plot-area><table:table table:name="local-table"><table:table-header-rows><table:table-row>${cell("string", "")}${cell("string", "Fees")}</table:table-row></table:table-header-rows><table:table-rows>${rows}</table:table-rows></table:table></chart:chart></office:chart></office:body></office:document>`;
    const image = (size: string) => `<draw:frame text:anchor-type="as-char" svg:width="${size}" svg:height="${size}"><draw:image><office:binary-data>${picture}</office:binary-data></draw:image></draw:frame>`;
    const link = '<text:a xmlns:xlink="http://www.w3.org/1999/xlink" xlink:type="simple" xlink:href="https://example.com/">ZZ link</text:a>';
    const note = '<text:note text:note-class="footnote"><text:note-citation>1</text:note-citation><text:note-body><text:p>ZZ footnote</text:p></text:note-body></text:note>';
    return `<?xml version="1.0" encoding="UTF-8"?><office:document ${NS} office:version="1.3" office:mimetype="application/vnd.oasis.opendocument.text"><office:font-face-decls><style:font-face style:name="F" svg:font-family="Caladea"/></office:font-face-decls><office:styles><style:style style:name="Standard" style:family="paragraph"><style:text-properties style:font-name="F"/></style:style></office:styles><office:automatic-styles><style:page-layout style:name="pm"><style:page-layout-properties fo:page-width="21cm" fo:page-height="29.7cm" fo:margin="2cm"/><style:header-style/><style:footer-style/></style:page-layout></office:automatic-styles><office:master-styles><style:master-page style:name="Standard" style:page-layout-name="pm"><style:header><text:p text:style-name="Standard">ZZ header ${image("1cm")}</text:p></style:header><style:footer><text:p text:style-name="Standard">ZZ footer</text:p></style:footer></style:master-page></office:master-styles><office:body><office:text><text:p text:style-name="Standard">ZZ body${note} ${link}</text:p><text:p>${image("4cm")}</text:p><text:p><draw:frame text:anchor-type="as-char" svg:width="8cm" svg:height="6cm"><draw:object>${chart}</draw:object></draw:frame></text:p></office:text></office:body></office:document>`;
  }

  const folder = mkdtempSync(join(tmpdir(), "rich-word-"));
  try {
    writeFileSync(join(folder, "rich.fodt"), flatDocument(Buffer.from(picture).toString("base64")));
    spawnSync("soffice", ["--headless", "--norestore", "-env:UserInstallation=" + pathToFileURL(join(folder, "profile")).href, "--convert-to", "docx", "--outdir", folder, join(folder, "rich.fodt")], { stdio: "ignore", timeout: 60_000 });
    const zip = await JSZip.loadAsync(readFileSync(join(folder, "rich.docx")));
    const font = Buffer.from(readFileSync("assets/fonts/Caladea-Regular.ttf"));
    const key = Buffer.from(GUID.replace(/[{}-]/g, ""), "hex").reverse();
    for (let index = 0; index < 32; index += 1) font[index]! ^= key[index % 16]!;
    zip.file("word/fonts/font1.odttf", font);
    zip.file("word/_rels/fontTable.xml.rels", '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rFont" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/font" Target="fonts/font1.odttf"/></Relationships>');
    const table = (await zip.file("word/fontTable.xml")!.async("string")).replace(/(<w:font w:name="Caladea">[\s\S]*?)(<\/w:font>)/, `$1<w:embedRegular r:id="rFont" w:fontKey="${GUID}"/>$2`);
    zip.file("word/fontTable.xml", table);
    const types = await zip.file("[Content_Types].xml")!.async("string");
    zip.file("[Content_Types].xml", types.replace("<Default ", '<Default Extension="odttf" ContentType="application/vnd.openxmlformats-officedocument.obfuscatedFont"/><Default '));
    return await zip.generateAsync({ type: "uint8array" });
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}
