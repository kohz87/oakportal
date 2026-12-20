import { describe, expect, it, vi } from "vitest";

const findFirst = vi.fn();
const readStoredFile = vi.fn();
vi.mock("@/lib/db/scoped", () => ({ getScopedDb: () => ({ workspaceLetterhead: { findFirst } }) }));
vi.mock("@/lib/storage/read-file", () => ({ readStoredFile: (...args: unknown[]) => readStoredFile(...args) }));

const { readPublicFormLogo } = await import("./read-public-form-logo");

const ctx = { workspaceId: "w1" } as never;

describe("readPublicFormLogo", () => {
  it("returns null when the workspace has no logo", async () => {
    findFirst.mockResolvedValueOnce({ logoFileId: null });
    expect(await readPublicFormLogo(ctx)).toBeNull();
    expect(readStoredFile).not.toHaveBeenCalled();
  });

  it("returns the stored bytes and type without a staff permission check", async () => {
    findFirst.mockResolvedValueOnce({ logoFileId: "file-1" });
    readStoredFile.mockResolvedValueOnce({ file: { mimeType: "image/png" }, bytes: new Uint8Array([137, 80]) });
    const logo = await readPublicFormLogo(ctx);
    expect(logo?.mimeType).toBe("image/png");
    expect(readStoredFile).toHaveBeenCalledWith(ctx, "file-1");
  });
});
