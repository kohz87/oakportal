import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({}) }));
vi.mock("@/server/forms/read-submission-upload", () => ({
  readSubmissionUpload: async () => ({ name: "银行对账单 Kopi Lane.pdf", mimeType: "application/pdf", bytes: Buffer.from("x") }),
}));

import { GET } from "./route";

describe("form response file download", () => {
  it("keeps a non-ASCII name with an RFC 5987 filename* and never serves inline", async () => {
    const res = await GET(new Request("http://localhost/x"), { params: Promise.resolve({ id: "f", rid: "r", uploadId: "u" }) });
    const header = res.headers.get("Content-Disposition") ?? "";
    expect(header.startsWith("attachment;")).toBe(true);
    expect(header).toContain("filename*=UTF-8''%E9%93%B6");
    expect(header).toContain("Kopi%20Lane.pdf");
    expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
  });
});
