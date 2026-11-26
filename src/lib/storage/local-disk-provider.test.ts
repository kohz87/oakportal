import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { LocalDiskProvider } from "./local-disk-provider";

let root: string;

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "oakportal-storage-"));
});

afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});

describe("LocalDiskProvider", () => {
  it("stores, reads, checks and removes bytes under nested keys", async () => {
    const provider = new LocalDiskProvider(root);
    const key = "ws1/2026/11/abc-harbourline-statement.txt";
    await provider.put(key, new TextEncoder().encode("Harbourline statement"));

    expect(await provider.exists(key)).toBe(true);
    expect(Buffer.from(await provider.get(key)).toString("utf8")).toBe("Harbourline statement");

    await provider.remove(key);
    expect(await provider.exists(key)).toBe(false);
  });

  it("reports a missing file as not existing", async () => {
    const provider = new LocalDiskProvider(root);
    expect(await provider.exists("ws1/none.txt")).toBe(false);
  });

  it.each(["../escape.txt", "a/../../escape.txt", "/etc/passwd", "C:\\windows", "", "bad\0name"])(
    "rejects unsafe key %j",
    async (key) => {
      const provider = new LocalDiskProvider(root);
      await expect(provider.put(key, new Uint8Array([1]))).rejects.toThrow(/not allowed/);
      await expect(provider.get(key)).rejects.toThrow(/not allowed/);
    },
  );
});
