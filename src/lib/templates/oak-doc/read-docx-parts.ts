import type JSZip from "jszip";

const PART = /^word\/(document|header\d+|footer\d+)\.xml$/i;

// The names of the Word parts that hold text and fields: the main document, then headers and footers.
export function readDocxParts(zip: JSZip): string[] {
  return Object.keys(zip.files)
    .filter((name) => PART.test(name))
    .sort((a, b) => (a === "word/document.xml" ? -1 : b === "word/document.xml" ? 1 : a.localeCompare(b)));
}
