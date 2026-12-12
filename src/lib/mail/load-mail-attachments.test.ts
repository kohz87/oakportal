import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { isMailMaybeSent } from "./is-mail-maybe-sent";
import { loadMailAttachments } from "./load-mail-attachments";
import type { MailMessage } from "./types";

const h = vi.hoisted(() => ({
  read: vi.fn<(ctx: unknown, id: string) => Promise<{ file: { mimeType: string }; bytes: Uint8Array }>>(),
}));
vi.mock("@/lib/storage/read-file", () => ({ readStoredFile: h.read }));

const ctx = {} as Ctx;
const files: Record<string, { mimeType: string; bytes: Uint8Array }> = {};
const withFiles = (attachments: MailMessage["attachments"]): MailMessage => ({
  to: ["mei.ling@kopi.example"],
  subject: "Signed: share transfer",
  text: "Short.",
  attachments,
});

beforeEach(() => {
  vi.clearAllMocks();
  files["f1"] = { mimeType: "application/pdf", bytes: new Uint8Array([1, 2, 3]) };
  files["f2"] = { mimeType: "application/pdf", bytes: new Uint8Array([4, 5]) };
  h.read.mockImplementation(async (_ctx, id) => {
    const file = files[id];
    if (!file) throw new Error("no such file");
    return { file: { mimeType: file.mimeType }, bytes: file.bytes };
  });
});

describe("loadMailAttachments", () => {
  it("returns nothing and reads nothing when there are no files", async () => {
    expect(await loadMailAttachments(ctx, "smtp", withFiles(undefined))).toEqual([]);
    expect(await loadMailAttachments(ctx, "smtp", withFiles([]))).toEqual([]);
    expect(h.read).not.toHaveBeenCalled();
  });

  it("returns each file with the name from the message and the type from the stored file, in order", async () => {
    const out = await loadMailAttachments(ctx, "smtp", withFiles([
      { name: "A (signed).pdf", storedFileId: "f1" },
      { name: "Certificate.pdf", storedFileId: "f2" },
    ]));
    expect(out).toEqual([
      { name: "A (signed).pdf", contentType: "application/pdf", bytes: new Uint8Array([1, 2, 3]) },
      { name: "Certificate.pdf", contentType: "application/pdf", bytes: new Uint8Array([4, 5]) },
    ]);
  });

  it("refuses files that are too large for Graph with a code that says nothing was sent", async () => {
    files["big"] = { mimeType: "application/pdf", bytes: new Uint8Array(3_000_000) };
    const err = await loadMailAttachments(ctx, "graph", withFiles([{ name: "Big.pdf", storedFileId: "big" }])).catch((e: unknown) => e);
    expect(err).toMatchObject({ code: "MAIL_TOO_LARGE", httpStatus: 422 });
    expect(isMailMaybeSent(err)).toBe(false);
  });

  it("lets a read failure through unchanged", async () => {
    const err = await loadMailAttachments(ctx, "smtp", withFiles([{ name: "Gone.pdf", storedFileId: "missing" }])).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(Error);
    expect((err as Error).message).toBe("no such file");
    expect(isMailMaybeSent(err)).toBe(false);
  });
});
