import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeEach, expect, it, vi } from "vitest";
import { PermissionError } from "@/lib/errors";

const dir = mkdtempSync(path.join(tmpdir(), "oak-fonts-"));
vi.mock("./font-dir-candidates", () => ({ fontDirCandidates: () => [dir] }));
const requireCtx = vi.hoisted(() => vi.fn());
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx }));
vi.mock("./read-font-file", () => ({ readFontFile: (name: string) => new TextEncoder().encode("ZZ " + name) }));

const { bundledFonts } = await import("./bundled-fonts");
const { GET } = await import("@/app/(staff)/document-fonts/[file]/route");
const ask = (file: string) => GET(new Request("http://localhost/document-fonts/" + file), { params: Promise.resolve({ file }) });

beforeEach(() => requireCtx.mockReset().mockResolvedValue({}));
afterAll(() => rmSync(dir, { recursive: true }));

it("offers a font only when all four of its files are there", () => {
  expect(bundledFonts()).toEqual([]);
  for (const face of ["Regular", "Bold", "Italic"]) writeFileSync(path.join(dir, "Carlito-" + face + ".ttf"), "");
  expect(bundledFonts()).toEqual([]);
  writeFileSync(path.join(dir, "Carlito-BoldItalic.ttf"), "");
  expect(bundledFonts()).toEqual(["calibri"]);
});

it("serves the files of those fonts to staff, and nothing else", async () => {
  const good = await ask("Carlito-Bold.ttf");
  expect([good.status, good.headers.get("Content-Type"), await good.text()]).toEqual([200, "font/ttf", "ZZ Carlito-Bold.ttf"]);
  for (const file of ["Caladea-Bold.ttf", "NotoSans-Regular.ttf", "../package.json", "OFL-Carlito.txt", ""]) expect((await ask(file)).status).toBe(404);
  requireCtx.mockRejectedValueOnce(new PermissionError("Sign in to continue."));
  expect((await ask("Carlito-Bold.ttf")).status).toBe(403);
});
