import { createHash } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { LocalDiskProvider } from "@/lib/storage/local-disk-provider";
import { isRestorableWordFileKey } from "@/lib/backup/restore/is-restorable-word-file-key";
import { copyTemplateFiles } from "../../../scripts/migration/migrate/modules/docs/copy-template-files";
import type { MigrationContext } from "../../../scripts/migration/migrate/context/types";
import { collectGeneratedAssets } from "@/server/migration-import/template-files/collect-generated-assets";
import { copyTemplateAsset } from "@/server/migration-import/template-files/copy-template-asset";
import { copyTemplateAssets } from "@/server/migration-import/template-files/copy-template-assets";
import { describeTemplateFileCounts } from "@/server/migration-import/template-files/describe-template-file-counts";
import { isGeneratedAssetKey } from "@/server/migration-import/template-files/is-generated-asset-key";
import type { SourceFilesPort } from "../../../scripts/migration/migrate/source/source-port";

const WS = "tn_kopi";
const sha = (text: string): string => createHash("sha256").update(text).digest("hex");
const bytes = (text: string): Uint8Array => new TextEncoder().encode(text);
const keyOf = (documentId: string, name: string): string => WS + "/generated-documents/" + documentId + "/oakdoc/" + name + ".docx";
const record = (documentId: string, name: string, text: string) => ({ documentEngine: "OAKDOC", oakDocGenerated: { storageKey: keyOf(documentId, name), sha256: sha(text), fileSize: bytes(text).byteLength } });
const backupWith = (files: Record<string, string>): SourceFilesPort => ({ readFile: async (key) => (key in files ? bytes(files[key]!) : null) });

let root: string;
let provider: LocalDiskProvider;
beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "oakgen-"));
  provider = new LocalDiskProvider(root);
});
afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});

describe("collectGeneratedAssets", () => {
  it("reads the Word file a generated document records, tied to that document", () => {
    expect(collectGeneratedAssets("d1", record("d1", "a", "one"))).toEqual([{ storageKey: keyOf("d1", "a"), sha256: sha("one"), size: 3, documentId: "d1" }]);
  });
  it("ignores a record that is not a usable reference", () => {
    expect(collectGeneratedAssets("d1", null)).toEqual([]);
    expect(collectGeneratedAssets("d1", { documentEngine: "OAKDOC" })).toEqual([]);
    expect(collectGeneratedAssets("d1", { oakDocGenerated: { storageKey: keyOf("d1", "a"), sha256: "nope" } })).toEqual([]);
    expect(collectGeneratedAssets("d1", [])).toEqual([]);
  });
});

describe("isGeneratedAssetKey", () => {
  it("allows only a Word file in the document's own folder of its own workspace", () => {
    expect(isGeneratedAssetKey(WS, "d1", keyOf("d1", "a"))).toBe(true);
    expect(isGeneratedAssetKey(WS, "d2", keyOf("d1", "a"))).toBe(false);
    expect(isGeneratedAssetKey("other", "d1", keyOf("d1", "a"))).toBe(false);
    expect(isGeneratedAssetKey(WS, "d1", WS + "/templates/oakdoc/assets/a.docx")).toBe(false);
    expect(isGeneratedAssetKey(WS, "d1", WS + "/generated-documents/d1/oakdoc/a.pdf")).toBe(false);
    expect(isGeneratedAssetKey(WS, "d1", WS + "/generated-documents/d1/oakdoc/../../x.docx")).toBe(false);
    expect(isGeneratedAssetKey(WS, "d1", WS + "/generated-documents/d1/oakdoc/%2e%2e.docx")).toBe(false);
    expect(isGeneratedAssetKey(WS, "d1", WS + "/generated-documents/d1/oakdoc/sub/a.docx")).toBe(false);
    expect(isGeneratedAssetKey(WS, "", keyOf("", "a"))).toBe(false);
  });
});

describe("restoring a generated document's Word file", () => {
  const asset = (documentId: string, name: string, text: string) => collectGeneratedAssets(documentId, record(documentId, name, text))[0]!;

  it("copies a missing file that matches its record to its own folder, and refuses another document's folder", async () => {
    const files = backupWith({ [keyOf("d1", "a")]: "one" });
    expect(await copyTemplateAsset({ asset: asset("d1", "a", "one"), workspaceId: WS, files, provider, dryRun: false })).toBe("copied");
    expect(Buffer.from(await provider.get(keyOf("d1", "a"))).toString()).toBe("one");
    const crossed = { ...asset("d1", "a", "one"), documentId: "d2" };
    expect(await copyTemplateAsset({ asset: crossed, workspaceId: WS, files, provider, dryRun: false })).toBe("refused");
  });

  it("never overwrites, and does not copy bytes that do not match the record", async () => {
    await provider.put(keyOf("d1", "kept"), Buffer.from("on the server"));
    const files = backupWith({ [keyOf("d1", "kept")]: "from the backup", [keyOf("d1", "bad")]: "WRONG" });
    expect(await copyTemplateAsset({ asset: asset("d1", "kept", "on the server"), workspaceId: WS, files, provider, dryRun: false })).toBe("present");
    expect(await copyTemplateAsset({ asset: asset("d1", "kept", "something else"), workspaceId: WS, files, provider, dryRun: false })).toBe("differs");
    expect(Buffer.from(await provider.get(keyOf("d1", "kept"))).toString()).toBe("on the server");
    expect(await copyTemplateAsset({ asset: asset("d1", "bad", "right"), workspaceId: WS, files, provider, dryRun: false })).toBe("mismatch");
    expect(await provider.exists(keyOf("d1", "bad"))).toBe(false);
  });

  it("counts them apart from the template files and describes them in plain English", async () => {
    const counts = await copyTemplateAssets({
      contentJsons: [],
      extraAssets: [asset("d1", "a", "one"), asset("d2", "b", "two")],
      workspaceId: WS,
      files: backupWith({ [keyOf("d1", "a")]: "one" }),
      provider,
      dryRun: false,
    });
    expect(counts).toEqual({ found: 2, copied: 1, present: 0, differs: 0, missing: 1, tooLarge: 0, mismatch: 0, refused: 0 });
    expect(describeTemplateFileCounts(counts, "restored", "Generated documents' Word files", "the document's own folder")).toBe("Generated documents' Word files: 2 used (1 restored, 1 not in the backup).");
    expect(describeTemplateFileCounts({ ...counts, refused: 1 }, "restored", "Generated documents' Word files", "the document's own folder")).toContain("2 used (1 restored, 1 not in the backup, 1 refused because the record points outside the document's own folder).");
  });
});

describe("the import step for generated documents' Word files", () => {
  it("copies each into its own document's folder, and warns about the ones it could not copy", async () => {
    const previous = process.env.STORAGE_PATH;
    process.env.STORAGE_PATH = root;
    try {
      const tables: Record<string, unknown[]> = {
        generated_documents: [
          { id: "d1", metadata: record("d1", "a", "one") },
          { id: "d2", metadata: JSON.stringify(record("d2", "a", "two")) },
          { id: "d3", metadata: record("d3", "a", "three") },
          { id: "d4", metadata: record("d1", "b", "crossed") },
          { id: "d5", metadata: null },
        ],
      };
      const ctx = {
        workspaceId: WS,
        sourceTenantId: WS,
        dryRun: false,
        files: backupWith({ [keyOf("d1", "a")]: "one", [keyOf("d2", "a")]: "two", [keyOf("d1", "b")]: "crossed" }),
        source: { readTable: async (read: { table: string }) => tables[read.table] ?? [] },
      } as unknown as MigrationContext;
      const warnings = await copyTemplateFiles(ctx);
      expect(Buffer.from(await provider.get(keyOf("d1", "a"))).toString()).toBe("one");
      expect(Buffer.from(await provider.get(keyOf("d2", "a"))).toString()).toBe("two");
      expect(await provider.exists(keyOf("d3", "a"))).toBe(false);
      expect(await provider.exists(keyOf("d1", "b"))).toBe(false);
      expect(warnings).toHaveLength(1);
      expect(warnings[0]?.message).toBe("Generated documents' Word files: 4 used (2 copied, 1 not in the backup, 1 refused because the record points outside the document's own folder).");
      const dry = await copyTemplateFiles({ ...ctx, dryRun: true } as MigrationContext);
      expect(dry[0]?.message).toContain("2 already there");
    } finally {
      if (previous === undefined) delete process.env.STORAGE_PATH;
      else process.env.STORAGE_PATH = previous;
    }
  });
});

describe("isRestorableWordFileKey", () => {
  const docs = [{ id: "d1", metadata: record("d1", "a", "one") }];
  it("accepts a template folder, and a generated file only for a restored document that names it", () => {
    expect(isRestorableWordFileKey(WS, WS + "/templates/oakdoc/assets/a.docx", [])).toBe(true);
    expect(isRestorableWordFileKey(WS, keyOf("d1", "a"), docs)).toBe(true);
    expect(isRestorableWordFileKey(WS, keyOf("d1", "a"), [])).toBe(false);
    expect(isRestorableWordFileKey(WS, keyOf("d1", "b"), docs)).toBe(false);
    expect(isRestorableWordFileKey(WS, keyOf("d2", "a"), docs)).toBe(false);
    expect(isRestorableWordFileKey("other", keyOf("d1", "a"), docs)).toBe(false);
  });
});

describe("two documents naming the same file", () => {
  it("are two entries: the owner's is copied and the other's is refused", async () => {
    const own = collectGeneratedAssets("d1", record("d1", "a", "one"))[0]!;
    const claimed = { ...own, documentId: "d2" };
    const counts = await copyTemplateAssets({ contentJsons: [], extraAssets: [own, claimed], workspaceId: WS, files: backupWith({ [keyOf("d1", "a")]: "one" }), provider, dryRun: false });
    expect(counts).toMatchObject({ found: 2, copied: 1, refused: 1 });
  });
});
