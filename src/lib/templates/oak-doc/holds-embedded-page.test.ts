import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { decodeXmlPart } from "./decode-xml-part";
import { holdsEmbeddedPage } from "./holds-embedded-page";

const ascii = (text: string) => Buffer.from(text, "latin1");
// "中国" in GB2312, "日ソ" in Shift_JIS (the second byte of ソ is a backslash), "한" in EUC-KR and "中" in Big5.
const WORDS: Record<string, [number[], string]> = {
  GB2312: [[0xd6, 0xd0, 0xb9, 0xfa], "中国"], gb18030: [[0xd6, 0xd0], "中"], Shift_JIS: [[0x93, 0xfa, 0x83, 0x5c], "日ソ"], "EUC-KR": [[0xc7, 0xd1], "한"], Big5: [[0xa4, 0xa4], "中"],
  "ISO-2022-JP": [[0x1b, 0x24, 0x42, 0x46, 0x7c, 0x1b, 0x28, 0x42], "日"], "iso-8859-1": [[0xe9], "é"], "windows-1251": [[0xc6], "Ж"],
};
const part = (encoding: string, inside: Uint8Array) => Buffer.concat([ascii(`<?xml version="1.0" encoding="${encoding}"?><item>`), inside, ascii("</item>")]);

describe("a part of a Word file in another encoding", () => {
  it("is decoded and let through, also a template's own Chinese or Japanese data", () => {
    for (const [encoding, [bytes, words]] of Object.entries(WORDS)) {
      const made = part(encoding, Buffer.from(bytes));
      expect(decodeXmlPart(made), encoding).toContain("<item>" + words + "</item>");
      expect(holdsEmbeddedPage("customXml/item1.xml", made), encoding).toBe(false);
    }
  });

  it("is still searched for an embedded page, wherever it stands among the words", () => {
    fc.assert(
      fc.property(fc.constantFrom(...Object.keys(WORDS)), fc.nat(5), fc.nat(5), fc.constantFrom("", "w:", "q:"), (encoding, before, after, prefix) => {
        const [bytes] = WORDS[encoding]!;
        const words = (times: number) => Buffer.concat(Array(times).fill(Buffer.from(bytes)));
        const made = part(encoding, Buffer.concat([words(before), ascii(`<${prefix}altChunk r:id="x1"/>`), words(after)]));
        expect(holdsEmbeddedPage("word/document.xml", made)).toBe(true);
      }),
    );
  });

  it("finds one that only shows once decoded", () => {
    const split = ascii('<w:alt\x1b(BChunk r:id="x1"/>');
    expect(holdsEmbeddedPage("word/document.xml", part("ISO-2022-JP", split))).toBe(true);
  });

  it("is refused when the server cannot read it, or its declaration hides which it is", () => {
    for (const encoding of ["UTF-7", "IBM037", "ISO-2022-KR", "zz"]) expect(() => decodeXmlPart(part(encoding, ascii(""))), encoding).toThrow("cannot be read safely");
    expect(() => decodeXmlPart(ascii(`<?xml version="1.0"${" ".repeat(2000)}encoding="UTF-7"?><a/>`))).toThrow("cannot be read safely");
    expect(() => decodeXmlPart(ascii(`<?xml version="1.0 encoding='utf-8'" encoding="UTF-7"?><a/>`))).toThrow("cannot be read safely");
  });

  it("is not judged by the word encoding further on in the part", () => {
    const made = ascii('<?xml version="1.0"?><data encoding="base64">AAAA</data><?note end?>');
    expect(decodeXmlPart(made)).toBe(made.toString());
    expect(holdsEmbeddedPage("customXml/item1.xml", made)).toBe(false);
  });

  it("reads UTF-8 and UTF-16 with and without their first mark", () => {
    const text = '<?xml version="1.0" encoding="UTF-16"?><a>中é</a>';
    const little = Buffer.from(text, "utf16le");
    const big = Buffer.from(little).swap16();
    for (const made of [little, big, Buffer.concat([Buffer.from([0xff, 0xfe]), little]), Buffer.concat([Buffer.from([0xfe, 0xff]), big]), Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), Buffer.from(text.replace("16", "8"))])]) {
      expect(decodeXmlPart(made)).toContain("<a>中é</a>");
    }
  });
});
