import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";
import { BEFORE_FONTS } from "./knows-print-before-fonts";

const ENTRY = `
  export { renderLiveHtml } from "@/lib/live-doc/render-live-html";
  export { checkLiveJson } from "@/lib/live-doc/check-live-json";
  export { liveChangeSummary } from "@/lib/live-doc/live-change-summary";
  export { renderTemplateHtml } from "@/lib/templates/render-template-html";
  export { wrapDocumentHtml } from "@/server/generation/wrap-document-html";
  export { prepareDocumentBody } from "@/server/generation/prepare-document-body";
  export { readEditableHtml } from "@/server/generation/read-editable-html";
  export { prepareTemplateWrite } from "@/server/templates/prepare-template-write";
  export { pageFontOf } from "@/lib/templates/page-font-of";
  export { buildDocx } from "@/lib/docx/build-docx";
  export { embedPageFont } from "@/lib/pdf/embed-page-font";
  export { htmlToPdf } from "@/lib/pdf/html-to-pdf";
  export { htmlBand } from "@/lib/pdf/html-band";
  export { htmlToBlocks } from "@/lib/diff/html-to-blocks";
  export { buildEditorExtensions } from "@/components/editor/editor-extensions";
`;
export type PrintBeforeFonts = {
  renderLiveHtml: typeof import("@/lib/live-doc/render-live-html").renderLiveHtml;
  checkLiveJson: typeof import("@/lib/live-doc/check-live-json").checkLiveJson;
  liveChangeSummary: typeof import("@/lib/live-doc/live-change-summary").liveChangeSummary;
  renderTemplateHtml: typeof import("@/lib/templates/render-template-html").renderTemplateHtml;
  wrapDocumentHtml: (body: string, font?: "georgia" | "gelasio") => string;
  prepareDocumentBody: (html: string) => string;
  readEditableHtml: (content: string) => string;
  prepareTemplateWrite: typeof import("@/server/templates/prepare-template-write").prepareTemplateWrite;
  pageFontOf: (html: string) => "georgia" | "gelasio";
  buildDocx: typeof import("@/lib/docx/build-docx").buildDocx;
  embedPageFont: (html: string) => string;
  htmlToPdf: typeof import("@/lib/pdf/html-to-pdf").htmlToPdf;
  htmlBand: (html: string, margins: { left: number; right: number } | null) => string;
  htmlToBlocks: typeof import("@/lib/diff/html-to-blocks").htmlToBlocks;
  buildEditorExtensions: typeof import("@/components/editor/editor-extensions").buildEditorExtensions;
};

// The printing code as it was in a commit, that of before the fonts unless another is given, to hold what is printed now against. Nothing of it is written into the source.
export async function loadPrintBeforeFonts(commit = BEFORE_FONTS): Promise<PrintBeforeFonts> {
  const output = resolve("tests/output");
  mkdirSync(output, { recursive: true });
  const dir = mkdtempSync(join(output, "before-fonts-"));
  try {
    const tar = execFileSync("git", ["archive", commit, "src"], { maxBuffer: 400_000_000 });
    execFileSync("tar", ["-x", "-C", dir], { input: tar });
    const outfile = join(dir, "before.mjs");
    await build({ stdin: { contents: ENTRY, resolveDir: dir, loader: "ts" }, bundle: true, outfile, format: "esm", platform: "node", packages: "external", alias: { "@/generated": resolve("src/generated"), "@": join(dir, "src") }, logLevel: "error" });
    return (await import(/* @vite-ignore */ pathToFileURL(outfile).href)) as PrintBeforeFonts;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
