import { isTag, isText, type ParentNode } from "domhandler";
import { ValidationError } from "@/lib/errors";
import { decodeXmlPart } from "@/lib/templates/oak-doc/decode-xml-part";
import { decodeXmlText } from "@/lib/templates/oak-doc/decode-xml-text";
import { openDocxZip } from "@/lib/templates/oak-doc/open-docx-zip";
import { parseWordXml } from "@/lib/templates/oak-doc/parse-word-xml";
import { readZipBytes } from "@/lib/templates/oak-doc/read-zip-bytes";
import { noticeLetters, WORD_NOTICES } from "./word-notices";

// Every part of a Word file that can print: the text, headers, footers and notes, whatever they are called. Comments and the store of building blocks never do.
const PART = /^word\/(?!glossary\/|comments)[^/]+\.xml$/i;
// Text that stands apart from the words around it: a text box, and the older form of a drawing kept beside the new one.
const APART = new Set(["txbxContent", "Fallback"]);

// Whether the text of a Word file holds one of the two notices Oakcloud left for a Word file, however Word split it into runs, paragraphs or cells. Throws in plain English for a file that is no
// Word file or cannot be read safely.
export async function wordFileHasNotice(bytes: Uint8Array): Promise<boolean> {
  const zip = await openDocxZip(bytes);
  if (!zip.file("word/document.xml")) throw new ValidationError("That file is not a Word document.");
  const texts: string[] = [];
  // Never deeper than parseWordXml lets a part be.
  const read = (parent: ParentNode, text: string[]) => {
    for (const node of parent.children) {
      if (!isTag(node)) continue;
      const name = node.name.slice(node.name.indexOf(":") + 1);
      if (name === "t") text.push(decodeXmlText(node.children.filter(isText).map((one) => one.data).join("")));
      else if (name === "noBreakHyphen") text.push("-");
      else if (APART.has(name)) texts.push(textOf(node));
      // Words that were moved are read where they stand now.
      else if (name !== "moveFrom") read(node, text);
    }
  };
  const textOf = (parent: ParentNode) => {
    const text: string[] = [];
    read(parent, text);
    return text.join("");
  };
  for (const name of Object.keys(zip.files).filter((one) => PART.test(one))) {
    const part = await readZipBytes(zip, name);
    if (part) texts.push(textOf(parseWordXml(decodeXmlPart(part)).doc));
  }
  return texts.map(noticeLetters).some((text) => WORD_NOTICES.some((notice) => text.includes(notice)));
}
