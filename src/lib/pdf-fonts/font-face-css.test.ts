import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { DOCUMENT_FONTS, FONT_KEYS, type FontKey } from "@/lib/templates/letter/document-fonts";
import { wrapDocumentHtml } from "@/server/generation/wrap-document-html";

const ASSETS = resolve("assets/fonts");
const dir = mkdtempSync(join(tmpdir(), "oak-fonts-"));
vi.mock("./font-dir-candidates", () => ({ fontDirCandidates: () => [dir] }));
const error = vi.hoisted(() => vi.fn());
vi.mock("@/lib/log/logger", () => ({ logger: { error } }));

// The page as it is given to Chrome, on a server with the files of these fonts only.
async function embedWith(keys: readonly FontKey[], html: string, absent?: string) {
  for (const file of readdirSync(dir)) rmSync(join(dir, file));
  for (const key of keys) for (const face of ["Regular", "Bold", "Italic", "BoldItalic"]) symlinkSync(join(ASSETS, DOCUMENT_FONTS[key].files + "-" + face + ".ttf"), join(dir, DOCUMENT_FONTS[key].files + "-" + face + ".ttf"));
  if (absent) rmSync(join(dir, absent));
  vi.resetModules();
  const { embedPageFont } = await import("@/lib/pdf/embed-page-font");
  return embedPageFont(html);
}
const base64 = (file: string) => readFileSync(join(ASSETS, file)).toString("base64");
const inPage = (key: FontKey) => wrapDocumentHtml("<p>ZZ</p>", { font: key, sizePt: 10, lineHeight: 1.15, afterPt: 0 });

beforeEach(() => error.mockReset());
afterAll(() => rmSync(dir, { recursive: true }));

describe("the files of a document font", () => {
  it("are all in the repository, with their licences", () => {
    for (const key of FONT_KEYS) {
      const { files } = DOCUMENT_FONTS[key];
      for (const face of ["Regular", "Bold", "Italic", "BoldItalic"]) expect(existsSync(join(ASSETS, files + "-" + face + ".ttf")), files + face).toBe(true);
      expect(readFileSync(join(ASSETS, "OFL-" + files.replace(/Sans$|Serif$/, "") + ".txt"), "utf8")).toContain("SIL OPEN FONT LICENSE");
    }
  });

  it("go into the page, and nothing is reported", async () => {
    const page = await embedWith(FONT_KEYS, inPage("calibri"));
    expect(page).toContain("@font-face{font-family:Carlito;font-weight:700;font-style:italic;src:url(data:font/ttf;base64," + base64("Carlito-BoldItalic.ttf") + ")}");
    expect(error).not.toHaveBeenCalled();
  });

  it.each([
    ["calibri", ["arial", "times", "georgia"], "LiberationSans", "Arial"],
    ["cambria", ["arial", "times", "georgia"], "LiberationSerif", "Times New Roman"],
    ["times", ["arial", "georgia"], "Gelasio", "Georgia"],
    ["arial", ["georgia"], "Gelasio", "Georgia"],
  ] as const)("that are missing give way to the next bundled font, and the log says so: %s", async (key, there, files, label) => {
    const page = await embedWith(there, inPage(key));
    for (const [face, look] of [["Regular", "400;font-style:normal"], ["Bold", "700;font-style:normal"], ["Italic", "400;font-style:italic"], ["BoldItalic", "700;font-style:italic"]]) {
      expect(page.includes("@font-face{font-family:" + DOCUMENT_FONTS[key].family + ";font-weight:" + look + ";src:url(data:font/ttf;base64," + base64(files + "-" + face + ".ttf") + ")}"), face).toBe(true);
    }
    expect(error).toHaveBeenCalledWith(expect.stringContaining(DOCUMENT_FONTS[key].label + " are missing or cannot be read. Its words are printed in " + label + "."), expect.anything());
  });

  it("count as missing when one of the four is, and a server without any still prints", async () => {
    expect((await embedWith(FONT_KEYS, inPage("calibri"), "Carlito-Italic.ttf")).includes(base64("LiberationSans-Italic.ttf"))).toBe(true);
    expect(await embedWith([], inPage("calibri"))).toBe(inPage("calibri"));
    expect(error).toHaveBeenLastCalledWith(expect.stringContaining("No document font is on this server"), expect.anything());
  });
});
