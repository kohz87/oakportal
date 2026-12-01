import { mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ failWrite: false }));

vi.mock("node:fs/promises", async (importOriginal) => {
  const real = await importOriginal<typeof import("node:fs/promises")>();
  return {
    ...real,
    open: async (...args: Parameters<typeof real.open>) => {
      const handle = await real.open(...args);
      if (!state.failWrite) return handle;
      handle.writeFile = async () => {
        await real.writeFile(handle, "par");
        throw Object.assign(new Error("disk full"), { code: "ENOSPC" });
      };
      return handle;
    },
  };
});

const { LocalDiskProvider } = await import("./local-disk-provider");

let root: string;
beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "oakput-"));
  state.failWrite = false;
});
afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});

describe("LocalDiskProvider.putNew", () => {
  it("creates a file once and then reports false without touching it", async () => {
    const provider = new LocalDiskProvider(root);
    expect(await provider.putNew("ws/a.docx", new TextEncoder().encode("one"))).toBe(true);
    expect(await provider.putNew("ws/a.docx", new TextEncoder().encode("two"))).toBe(false);
    expect(Buffer.from(await provider.get("ws/a.docx")).toString()).toBe("one");
  });

  it("removes the partial file when the write fails after the file was created", async () => {
    const provider = new LocalDiskProvider(root);
    state.failWrite = true;
    await expect(provider.putNew("ws/b.docx", new TextEncoder().encode("whole file"))).rejects.toThrow("disk full");
    expect(await readdir(join(root, "ws"))).toEqual([]);
  });

  it("never removes a file it did not create", async () => {
    const provider = new LocalDiskProvider(root);
    await provider.put("ws/c.docx", new TextEncoder().encode("kept"));
    state.failWrite = true;
    expect(await provider.putNew("ws/c.docx", new TextEncoder().encode("new"))).toBe(false);
    expect(Buffer.from(await provider.get("ws/c.docx")).toString()).toBe("kept");
    void writeFile;
  });
});
