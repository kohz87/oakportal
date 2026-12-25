import { spawnSync } from "node:child_process";
import { chmod, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { buildDocx } from "@/lib/docx/build-docx";
import { convertDocxToPdf } from "./convert-docx-to-pdf";

const original = process.env.OAK_SOFFICE;
const made: string[] = [];
async function tempFolder(prefix: string): Promise<string> {
  const folder = await mkdtemp(join(tmpdir(), prefix));
  made.push(folder);
  return folder;
}
afterEach(async () => {
  await Promise.all(made.splice(0).map((folder) => rm(folder, { recursive: true, force: true })));
  if (original === undefined) delete process.env.OAK_SOFFICE;
  else process.env.OAK_SOFFICE = original;
  delete process.env.ZZ_SECRET_FOR_TESTS;
});

// A stand-in for soffice: a script run with the same arguments.
async function fakeSoffice(body: string): Promise<string> {
  const folder = await tempFolder("fake-soffice-");
  const path = join(folder, "soffice");
  await writeFile(path, "#!/bin/sh\n" + body + "\n");
  await chmod(path, 0o755);
  return path;
}
const alive = (pid: number): boolean => {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
};
const sample = () => buildDocx({ title: "T", bodyHtml: "<p>Hello from the converter</p>", pageSize: "A4", margins: { top: 20, right: 20, bottom: 20, left: 20 }, headerHtml: "", footerHtml: "" });

describe("convertDocxToPdf with a stand-in", () => {
  it("says unavailable, rather than failing, when LibreOffice is not installed", async () => {
    process.env.OAK_SOFFICE = "/nonexistent/soffice-for-tests";
    expect(await convertDocxToPdf(await sample())).toEqual({ kind: "unavailable" });
  });

  it("returns the PDF LibreOffice writes, run with a profile of its own", async () => {
    process.env.OAK_SOFFICE = await fakeSoffice('while [ "$1" != "--outdir" ]; do shift; done; printf "%%PDF-fake" > "$2/document.pdf"');
    const result = await convertDocxToPdf(await sample());
    expect(result.kind === "pdf" ? new TextDecoder().decode(result.bytes) : "").toBe("%PDF-fake");
  });

  it("passes the profile as a file URL, runs headless and has the file read as Word", async () => {
    const log = join(await tempFolder("fake-log-"), "args.txt");
    process.env.OAK_SOFFICE = await fakeSoffice('echo "$@" > ' + log + '; while [ "$1" != "--outdir" ]; do shift; done; printf x > "$2/document.pdf"');
    await convertDocxToPdf(await sample());
    const args = await readFile(log, "utf8");
    expect(args).toMatch(/--headless/);
    expect(args).toContain("--infilter=MS Word 2007 XML");
    expect(args).toMatch(/-env:UserInstallation=file:\/\/\/\S+\/profile/);
  });

  it("gives LibreOffice only the environment values it needs", async () => {
    const log = join(await tempFolder("fake-log-"), "env.txt");
    process.env.ZZ_SECRET_FOR_TESTS = "made-up";
    process.env.OAK_SOFFICE = await fakeSoffice("env | cut -d= -f1 > " + log + '; while [ "$1" != "--outdir" ]; do shift; done; printf x > "$2/document.pdf"');
    await convertDocxToPdf(await sample());
    const names = (await readFile(log, "utf8")).trim().split("\n");
    expect(names).toEqual(expect.arrayContaining(["PATH", "HOME"]));
    // PWD, OLDPWD, SHLVL and _ come from the shell the stand-in runs in.
    expect(names.filter((name) => !/^(PATH|HOME|LANG|LANGUAGE|LC_\w+|TZ|TMPDIR|LD_LIBRARY_PATH|FONTCONFIG_\w+|XDG_DATA_DIRS|SAL_\w+|PWD|OLDPWD|SHLVL|_)$/.test(name))).toEqual([]);
  });

  it("fails, and is not 'unavailable', when LibreOffice runs and cannot convert", async () => {
    process.env.OAK_SOFFICE = await fakeSoffice("exit 1");
    await expect(convertDocxToPdf(await sample())).rejects.toThrow("LibreOffice could not turn the Word file into a PDF.");
  });

  it("fails in plain words when LibreOffice exits well but leaves no PDF", async () => {
    process.env.OAK_SOFFICE = await fakeSoffice("exit 0");
    await expect(convertDocxToPdf(await sample())).rejects.toThrow("LibreOffice could not turn the Word file into a PDF.");
  });

  it("kills the whole process group when a run takes too long", async () => {
    const pidFile = join(await tempFolder("fake-pid-"), "pid");
    process.env.OAK_SOFFICE = await fakeSoffice('sleep 60 &\necho $! > "' + pidFile + '"\nwait');
    await expect(convertDocxToPdf(await sample(), { timeoutMs: 600 })).rejects.toThrow("took too long");
    const pid = Number((await readFile(pidFile, "utf8")).trim());
    expect(pid).toBeGreaterThan(1);
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(alive(pid)).toBe(false);
  });
});

const hasSoffice = spawnSync("soffice", ["--version"]).status === 0;

describe.skipIf(!hasSoffice)("convertDocxToPdf with the real LibreOffice", () => {
  it("makes a real PDF, and two at a time share the machine", async () => {
    delete process.env.OAK_SOFFICE;
    const docx = await sample();
    const results = await Promise.all([convertDocxToPdf(docx), convertDocxToPdf(docx), convertDocxToPdf(docx)]);
    for (const result of results) {
      expect(result.kind).toBe("pdf");
      expect(result.kind === "pdf" ? new TextDecoder().decode(result.bytes.slice(0, 5)) : "").toBe("%PDF-");
    }
  }, 120_000);

  it("stops a real run that is given too little time, and leaves nothing running", async () => {
    delete process.env.OAK_SOFFICE;
    // Its own temporary folder, so that only this run is looked for: another test file may be running LibreOffice at the same time.
    const before = process.env.TMPDIR;
    const folder = await tempFolder("own-soffice-run-");
    process.env.TMPDIR = folder;
    try {
      await expect(convertDocxToPdf(await sample(), { timeoutMs: 80 })).rejects.toThrow("took too long");
    } finally {
      if (before === undefined) delete process.env.TMPDIR;
      else process.env.TMPDIR = before;
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
    const left = spawnSync("pgrep", ["-f", folder]);
    expect(left.stdout.toString().trim()).toBe("");
  }, 60_000);
});
