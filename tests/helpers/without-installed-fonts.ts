import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

// Runs this as on a server that has none of the document fonts installed, only one other font: a program started meanwhile finds no more than that. So
// a PDF shows the fonts of the list only when their files went with the page. One at a time, and start nothing else that needs fonts meanwhile.
export async function withoutInstalledFonts<T>(run: () => Promise<T>): Promise<T> {
  const dir = mkdtempSync(join(tmpdir(), "oak-no-fonts-"));
  const before = process.env.FONTCONFIG_FILE;
  try {
    mkdirSync(join(dir, "fonts"));
    symlinkSync(resolve("assets/fonts/NotoSans-Variable.ttf"), join(dir, "fonts", "NotoSans-Variable.ttf"));
    writeFileSync(join(dir, "fonts.conf"), '<?xml version="1.0"?><!DOCTYPE fontconfig SYSTEM "fonts.dtd"><fontconfig><dir>' + join(dir, "fonts") + "</dir><cachedir>" + join(dir, "cache") + "</cachedir></fontconfig>");
    process.env.FONTCONFIG_FILE = join(dir, "fonts.conf");
    return await run();
  } finally {
    if (before === undefined) delete process.env.FONTCONFIG_FILE;
    else process.env.FONTCONFIG_FILE = before;
    rmSync(dir, { recursive: true, force: true });
  }
}
