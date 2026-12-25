import { createHash } from "node:crypto";
import { mkdir, mkdtemp, rm, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { LocalDiskProvider } from "@/lib/storage/local-disk-provider";
import type { SourceFilesPort } from "../../../scripts/migration/migrate/source/source-port";
import { copyTemplateFiles } from "../../../scripts/migration/migrate/modules/docs/copy-template-files";
import type { MigrationContext } from "../../../scripts/migration/migrate/context/types";
import { collectTemplateAssets } from "@/server/migration-import/template-files/collect-template-assets";
import { copyTemplateAsset } from "@/server/migration-import/template-files/copy-template-asset";
import { copyTemplateAssets } from "@/server/migration-import/template-files/copy-template-assets";
import { describeTemplateFileCounts } from "@/server/migration-import/template-files/describe-template-file-counts";

const WS = "tn_kopi";
const sha = (text: string): string => createHash("sha256").update(text).digest("hex");
const bytes = (text: string): Uint8Array => new TextEncoder().encode(text);
const keyOf = (name: string): string => WS + "/templates/oakdoc/assets/" + name + ".docx";

function backupWith(files: Record<string, string>): SourceFilesPort {
  return { readFile: async (key) => (key in files ? bytes(files[key]) : null) };
}

function oakDoc(name: string, text: string, extra: Record<string, unknown> = {}) {
  return { oakDoc: { storageKey: keyOf(name), sha256: sha(text), fileSize: bytes(text).byteLength, fileName: name + ".docx" }, oakDocPartials: [], ...extra };
}

let root: string;
let provider: LocalDiskProvider;

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "oaktpl-"));
  provider = new LocalDiskProvider(root);
});
afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});

describe("collectTemplateAssets", () => {
  it("finds the template's own file and every pinned partial file, including nested pins", () => {
    const pin = { partialId: "p1", version: 1, sha256: sha("p"), storageKey: WS + "/template-partials/p1/oakdoc/x.docx", nested: [{ partialId: "p2", version: 1, sha256: sha("q"), storageKey: WS + "/template-partials/p2/oakdoc/y.docx", nested: [] }] };
    const found = collectTemplateAssets({ ...oakDoc("a", "one"), oakDocPartials: [pin] });
    expect(found.map((a) => a.storageKey)).toEqual([keyOf("a"), pin.storageKey, pin.nested[0].storageKey]);
    expect(found[0].size).toBe(3);
    expect(found[1].size).toBeNull();
  });

  it("reads JSON given as text and ignores damaged or unrelated records", () => {
    expect(collectTemplateAssets(JSON.stringify(oakDoc("a", "one")))).toHaveLength(1);
    expect(collectTemplateAssets({ oakDoc: { storageKey: keyOf("a"), sha256: "not-a-hash" } })).toEqual([]);
    expect(collectTemplateAssets("not json")).toEqual([]);
    expect(collectTemplateAssets(null)).toEqual([]);
    expect(collectTemplateAssets({ type: "doc", content: [] })).toEqual([]);
  });
});

describe("copyTemplateAsset", () => {
  const asset = (name: string, text: string) => ({ storageKey: keyOf(name), sha256: sha(text), size: bytes(text).byteLength });

  it("copies a file that is missing from storage to exactly its recorded key", async () => {
    const out = await copyTemplateAsset({ asset: asset("a", "one"), workspaceId: WS, files: backupWith({ [keyOf("a")]: "one" }), provider, dryRun: false });
    expect(out).toBe("copied");
    expect(Buffer.from(await provider.get(keyOf("a"))).toString()).toBe("one");
  });

  it("never overwrites a file that is already there", async () => {
    await provider.put(keyOf("a"), bytes("kept"));
    const out = await copyTemplateAsset({ asset: asset("a", "one"), workspaceId: WS, files: backupWith({ [keyOf("a")]: "one" }), provider, dryRun: false });
    expect(out).toBe("differs");
    expect(Buffer.from(await provider.get(keyOf("a"))).toString()).toBe("kept");
  });

  it("refuses bytes whose hash or size differs from the record and writes nothing", async () => {
    const wrongHash = await copyTemplateAsset({ asset: asset("a", "one"), workspaceId: WS, files: backupWith({ [keyOf("a")]: "two" }), provider, dryRun: false });
    const wrongSize = await copyTemplateAsset({ asset: { ...asset("b", "one"), size: 99 }, workspaceId: WS, files: backupWith({ [keyOf("b")]: "one" }), provider, dryRun: false });
    expect([wrongHash, wrongSize]).toEqual(["mismatch", "mismatch"]);
    expect(await provider.exists(keyOf("a"))).toBe(false);
    expect(await provider.exists(keyOf("b"))).toBe(false);
  });

  it("reports a damaged backup entry as a mismatch and an absent one as missing", async () => {
    const damaged: SourceFilesPort = { readFile: async () => Promise.reject(new Error("checksum")) };
    expect(await copyTemplateAsset({ asset: asset("a", "one"), workspaceId: WS, files: damaged, provider, dryRun: false })).toBe("mismatch");
    expect(await copyTemplateAsset({ asset: asset("a", "one"), workspaceId: WS, files: backupWith({}), provider, dryRun: false })).toBe("missing");
    expect(await copyTemplateAsset({ asset: asset("a", "one"), workspaceId: WS, files: null, provider, dryRun: false })).toBe("missing");
  });

  it("refuses keys outside the workspace's template folders", async () => {
    const files = backupWith({ "other/templates/oakdoc/assets/z.docx": "z", [WS + "/2026/11/vault.pdf"]: "z", [WS + "/templates/oakdoc/../../x"]: "z" });
    for (const key of ["other/templates/oakdoc/assets/z.docx", WS + "/2026/11/vault.pdf", WS + "/templates/oakdoc/../../x"]) {
      expect(await copyTemplateAsset({ asset: { storageKey: key, sha256: sha("z"), size: 1 }, workspaceId: WS, files, provider, dryRun: false })).toBe("refused");
    }
  });

  it("writes nothing on a dry run", async () => {
    const out = await copyTemplateAsset({ asset: asset("a", "one"), workspaceId: WS, files: backupWith({ [keyOf("a")]: "one" }), provider, dryRun: true });
    expect(out).toBe("copied");
    expect(await provider.exists(keyOf("a"))).toBe(false);
  });
});

describe("copyTemplateAssets and the import step", () => {
  it("counts each file once and describes the counts in plain English", async () => {
    const json = [oakDoc("a", "one"), oakDoc("a", "one"), oakDoc("b", "two"), oakDoc("c", "three")];
    const counts = await copyTemplateAssets({ contentJsons: json, workspaceId: WS, files: backupWith({ [keyOf("a")]: "one", [keyOf("b")]: "WRONG" }), provider, dryRun: false });
    expect(counts).toEqual({ found: 3, copied: 1, present: 0, differs: 0, missing: 1, tooLarge: 0, mismatch: 1, refused: 0 });
    expect(describeTemplateFileCounts(counts, "restored")).toBe(
      "Template files: 3 used (1 restored, 1 not in the backup, 1 not copied because they did not match their record).",
    );
    expect(describeTemplateFileCounts({ ...counts, found: 0 }, "restored")).toBe("Template files: none are used.");
  });

  it("copies template and partial files during an import and warns about the ones it could not copy", async () => {
    const previous = process.env.STORAGE_PATH;
    process.env.STORAGE_PATH = root;
    try {
      const tables: Record<string, unknown[]> = {
        document_templates: [{ content_json: oakDoc("a", "one") }, { content_json: oakDoc("gone", "none") }],
        template_partials: [{ content_json: oakDoc("p", "part") }],
      };
      const ctx = {
        workspaceId: WS,
        sourceTenantId: WS,
        dryRun: false,
        files: backupWith({ [keyOf("a")]: "one", [keyOf("p")]: "part" }),
        source: { readTable: async (read: { table: string }) => tables[read.table] ?? [] },
      } as unknown as MigrationContext;
      const warnings = await copyTemplateFiles(ctx);
      expect(await provider.exists(keyOf("a"))).toBe(true);
      expect(await provider.exists(keyOf("p"))).toBe(true);
      expect(warnings).toHaveLength(1);
      expect(warnings[0].message).toContain("1 not in the backup");
      expect(warnings[0].message).not.toContain("0 ");
      const again = await copyTemplateFiles(ctx);
      expect(again[0].message).toContain("2 already there");
    } finally {
      if (previous === undefined) delete process.env.STORAGE_PATH;
      else process.env.STORAGE_PATH = previous;
    }
  });
});

describe("copyTemplateAsset safety rules", () => {
  const asset = (name: string, text: string) => ({ storageKey: keyOf(name), sha256: sha(text), size: bytes(text).byteLength });

  it("refuses absolute paths, backslashes, percent-encoded dots and empty parts", async () => {
    const files = backupWith({});
    for (const key of ["/" + WS + "/templates/oakdoc/assets/a.docx", WS + "\\templates\\oakdoc\\a.docx", WS + "/templates/oakdoc/%2e%2e/%2e%2e/x.docx", WS + "/templates/oakdoc//a.docx", WS + "/templates/oakdoc/./a.docx"]) {
      expect(await copyTemplateAsset({ asset: { storageKey: key, sha256: sha("a"), size: 1 }, workspaceId: WS, files, provider, dryRun: false })).toBe("refused");
    }
  });

  it("hashes a file already in storage: the same is present, a different one is reported and kept", async () => {
    await provider.put(keyOf("same"), bytes("one"));
    await provider.put(keyOf("other"), bytes("something else"));
    const files = backupWith({ [keyOf("other")]: "one" });
    expect(await copyTemplateAsset({ asset: asset("same", "one"), workspaceId: WS, files, provider, dryRun: false })).toBe("present");
    expect(await copyTemplateAsset({ asset: asset("other", "one"), workspaceId: WS, files, provider, dryRun: false })).toBe("differs");
    expect(Buffer.from(await provider.get(keyOf("other"))).toString()).toBe("something else");
  });

  it("does not overwrite a file that appears after the check, and treats a dangling link as present", async () => {
    const racing = { id: "racing", exists: async () => false, get: async () => bytes(""), put: async () => undefined, remove: async () => undefined, openRead: async () => { throw new Error("not used"); }, startFile: async () => { throw new Error("not used"); }, putNew: async () => false };
    expect(await copyTemplateAsset({ asset: asset("a", "one"), workspaceId: WS, files: backupWith({ [keyOf("a")]: "one" }), provider: racing, dryRun: false })).toBe("present");
    const link = join(root, WS, "templates", "oakdoc", "assets", "dangling.docx");
    await mkdir(join(root, WS, "templates", "oakdoc", "assets"), { recursive: true });
    await symlink(join(root, "nowhere"), link);
    expect(await copyTemplateAsset({ asset: asset("dangling", "one"), workspaceId: WS, files: backupWith({ [keyOf("dangling")]: "one" }), provider, dryRun: false })).toBe("present");
    expect(await provider.exists(join("nowhere"))).toBe(false);
  });

  it("uses the backup's own listing: too large and mismatching files are told apart from missing ones without reading them", async () => {
    let reads = 0;
    const listing: Record<string, { size: number; sha256: string }> = {
      [keyOf("big")]: { size: 10 * 1024 * 1024 * 1024, sha256: sha("one") },
      [keyOf("bad")]: { size: 3, sha256: sha("zzz") },
      [keyOf("ok")]: { size: 3, sha256: sha("one") },
    };
    const files: SourceFilesPort = { inspectFile: (key) => listing[key] ?? null, readFile: async () => (reads++, bytes("one")) };
    expect(await copyTemplateAsset({ asset: asset("big", "one"), workspaceId: WS, files, provider, dryRun: false })).toBe("tooLarge");
    expect(await copyTemplateAsset({ asset: asset("bad", "one"), workspaceId: WS, files, provider, dryRun: false })).toBe("mismatch");
    expect(await copyTemplateAsset({ asset: asset("nope", "one"), workspaceId: WS, files, provider, dryRun: false })).toBe("missing");
    expect(reads).toBe(0);
    expect(await copyTemplateAsset({ asset: asset("ok", "one"), workspaceId: WS, files, provider, dryRun: false })).toBe("copied");
    expect(reads).toBe(1);
  });
});
