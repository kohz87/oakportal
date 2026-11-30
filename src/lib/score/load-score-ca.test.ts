import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { loadScoreCa } from "./load-score-ca";
import { ScoreCaError } from "./score-ca-error";

const dir = mkdtempSync(join(tmpdir(), "score-ca-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe("loadScoreCa", () => {
  it("reads a PEM once and serves it from memory after that", () => {
    const path = join(dir, "ca.crt");
    writeFileSync(path, "-----BEGIN CERTIFICATE-----\nMADEUP\n-----END CERTIFICATE-----\n");
    const first = loadScoreCa(path);
    rmSync(path);
    expect(loadScoreCa(path)).toBe(first);
  });

  it("names the path but not the content when the file is missing or not a certificate", () => {
    expect(() => loadScoreCa(join(dir, "missing.crt"))).toThrow(ScoreCaError);
    const bad = join(dir, "bad.crt");
    writeFileSync(bad, "TOP-SECRET-CONTENT");
    try {
      loadScoreCa(bad);
      expect.unreachable();
    } catch (err) {
      expect((err as Error).message).toContain(bad);
      expect((err as Error).message).not.toContain("TOP-SECRET");
    }
  });
});
