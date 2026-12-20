import { describe, expect, it, vi } from "vitest";
import { NotFoundError, PermissionError } from "@/lib/errors";

const readDraftUploadMock = vi.fn();

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({}) }));
vi.mock("@/server/forms/read-draft-upload", () => ({
  readDraftUpload: (...args: unknown[]) => readDraftUploadMock(...args),
}));

import { GET } from "./route";

const params = { params: Promise.resolve({ id: "f", did: "d", uploadId: "u" }) };

describe("draft file download", () => {
  it("serves an attachment with nosniff and a non-ASCII name as RFC 5987", async () => {
    readDraftUploadMock.mockResolvedValueOnce({ name: "银行对账单 Kopi Lane.pdf", mimeType: "application/pdf", bytes: Buffer.from("x") });
    const res = await GET(new Request("http://localhost/x"), params);
    const header = res.headers.get("Content-Disposition") ?? "";
    expect(header.startsWith("attachment;")).toBe(true);
    expect(header).toContain("filename*=UTF-8''%E9%93%B6");
    expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(res.headers.get("Cache-Control")).toBe("private, no-store");
  });

  it("still serves an HTML file as an attachment, never inline", async () => {
    readDraftUploadMock.mockResolvedValueOnce({ name: "page.html", mimeType: "text/html", bytes: Buffer.from("<script>x</script>") });
    const res = await GET(new Request("http://localhost/x"), params);
    expect(res.headers.get("Content-Disposition")?.startsWith("attachment;")).toBe(true);
  });

  it("answers 404 when the file is not found", async () => {
    readDraftUploadMock.mockRejectedValueOnce(new NotFoundError("File not found"));
    const res = await GET(new Request("http://localhost/x"), params);
    expect(res.status).toBe(404);
  });

  it("answers 403 when the person may not read forms", async () => {
    readDraftUploadMock.mockRejectedValueOnce(new PermissionError("No access"));
    const res = await GET(new Request("http://localhost/x"), params);
    expect(res.status).toBe(403);
  });
});
