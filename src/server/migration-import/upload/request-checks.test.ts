import { describe, expect, it } from "vitest";
import { isImportStoredPath } from "./is-import-stored-path";
import { importStoredPath } from "./import-stored-path";
import { isSameOriginRequest } from "./is-same-origin-request";
import { oakcloudImportMaxBytes, DEFAULT_OAKCLOUD_IMPORT_MAX_BYTES } from "./oakcloud-import-max-bytes";
import { oakcloudImportEnabled } from "../access/oakcloud-import-enabled";
import { readDeclaredLength } from "./read-declared-length";
import { readUploadFileName } from "./read-upload-file-name";
import { resolveImportFile } from "./resolve-import-file";
import { startsWithOakbackupMagic } from "./oakbackup-magic";
import { isStagedFileName } from "../staged/is-staged-file-name";
import { uploadRefusalMessage } from "./upload-refusal-message";

describe("upload request checks", () => {
  it("accepts only same-origin fetch metadata", () => {
    expect(isSameOriginRequest(new Headers({ "sec-fetch-site": "same-origin" }))).toBe(true);
    expect(isSameOriginRequest(new Headers({ "sec-fetch-site": "cross-site" }))).toBe(false);
    expect(isSameOriginRequest(new Headers({ "sec-fetch-site": "none" }))).toBe(false);
    expect(isSameOriginRequest(new Headers())).toBe(false);
  });

  it("reads a plain Content-Length and ignores anything else", () => {
    expect(readDeclaredLength(new Headers({ "content-length": "2048" }))).toBe(2048);
    expect(readDeclaredLength(new Headers({ "content-length": "2e9" }))).toBeNull();
    expect(readDeclaredLength(new Headers())).toBeNull();
  });

  it("falls back to a safe file name", () => {
    expect(readUploadFileName(new Headers())).toBe("backup.oakbackup");
    expect(readUploadFileName(new Headers({ "x-oakbackup-name": encodeURIComponent("Kopi Lane.oakbackup") }))).toBe("Kopi Lane.oakbackup");
    expect(readUploadFileName(new Headers({ "x-oakbackup-name": "%E0%A4%A" }))).toBe("backup.oakbackup");
  });

  it("is on by default and off only for the exact value false", () => {
    expect(oakcloudImportEnabled({})).toBe(true);
    expect(oakcloudImportEnabled({ OAKCLOUD_IMPORT_ENABLED: "true" })).toBe(true);
    expect(oakcloudImportEnabled({ OAKCLOUD_IMPORT_ENABLED: "false" })).toBe(false);
    expect(oakcloudImportEnabled({ OAKCLOUD_IMPORT_ENABLED: "FALSE" })).toBe(true);
  });

  it("defaults the size limit to 50 GB and accepts a positive override", () => {
    expect(DEFAULT_OAKCLOUD_IMPORT_MAX_BYTES).toBe(50 * 1024 ** 3);
    expect(oakcloudImportMaxBytes({})).toBe(50 * 1024 ** 3);
    expect(oakcloudImportMaxBytes({ OAKCLOUD_IMPORT_MAX_BYTES: "1024" })).toBe(1024);
    expect(oakcloudImportMaxBytes({ OAKCLOUD_IMPORT_MAX_BYTES: "-5" })).toBe(50 * 1024 ** 3);
    expect(oakcloudImportMaxBytes({ OAKCLOUD_IMPORT_MAX_BYTES: "abc" })).toBe(50 * 1024 ** 3);
  });

  it("builds and resolves only plain stored names inside the imports folder", () => {
    expect(importStoredPath("c123abc.oakbackup")).toBe("imports/c123abc.oakbackup");
    expect(() => importStoredPath("../escape.oakbackup")).toThrow();
    expect(isImportStoredPath("imports/a-b_c.oakbackup")).toBe(true);
    expect(isImportStoredPath("imports/../secret.oakbackup")).toBe(false);
    expect(isImportStoredPath("/etc/passwd")).toBe(false);
    const env = { STORAGE_PATH: "/srv/oakportal-storage" };
    expect(resolveImportFile("imports/x.oakbackup", env)).toBe("/srv/oakportal-storage/imports/x.oakbackup");
    expect(() => resolveImportFile("imports/../../etc/passwd", env)).toThrow();
  });

  it("checks the magic on the first eight bytes only", () => {
    expect(startsWithOakbackupMagic(new TextEncoder().encode("OAKBAK01 and more"))).toBe(true);
    expect(startsWithOakbackupMagic(new TextEncoder().encode("OAKBAK02"))).toBe(false);
    expect(startsWithOakbackupMagic(new TextEncoder().encode("OAKBAK0"))).toBe(false);
  });

  it("accepts only plain .oakbackup names for picking, and words the refusals", () => {
    expect(isStagedFileName("Harbourline-2026.oakbackup")).toBe(true);
    expect(isStagedFileName("../x.oakbackup")).toBe(false);
    expect(isStagedFileName("a.b.oakbackup")).toBe(false);
    expect(uploadRefusalMessage("magic")).toContain("not an Oakcloud backup");
    expect(uploadRefusalMessage("oakportal-backup")).toBe(
      "This is an Oakportal backup. This page only imports Oakcloud backups. To restore, use Restore in the list on Backup and restore.",
    );
  });
});
