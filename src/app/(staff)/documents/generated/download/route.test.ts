import { beforeEach, describe, expect, it, vi } from "vitest";
import { ConflictError } from "@/lib/errors";
import { POST } from "./route";

const build = vi.hoisted(() => ({ run: vi.fn(), logged: vi.fn() }));
vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({}) }));
vi.mock("@/lib/log/log-unexpected-error", () => ({ logUnexpectedError: build.logged }));
vi.mock("@/server/generation/build-generated-zip", () => ({ buildGeneratedZip: build.run }));

const post = () =>
  POST(
    new Request("http://app.test/documents/generated/download", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ documentIds: ["d1", "d2"] }),
    }),
  );

describe("Download generated documents", () => {
  beforeEach(() => {
    build.run.mockReset();
    build.logged.mockClear();
  });

  it("sends the zip as a download and lists the ids left out in a header", async () => {
    build.run.mockResolvedValueOnce({ bytes: new Uint8Array([1]), name: "Generated documents 17 Dec 2026.zip", skipped: [{ id: "d2", title: "ZZ UX TEST", code: "no-pdf", reason: "x" }] });
    const response = await post();
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Disposition")).toContain("attachment");
    expect(JSON.parse(decodeURIComponent(response.headers.get("X-Skipped")!))).toEqual([["d2", "no-pdf"]]);
    expect(response.headers.get("X-Skipped-Count")).toBe("1");
  });

  it("answers a refusal with its own sentence and status", async () => {
    build.run.mockRejectedValueOnce(new ConflictError("None of these documents has a PDF to download."));
    const response = await post();
    expect(response.status).toBe(409);
    expect(await response.text()).toBe("None of these documents has a PDF to download.");
  });

  it("answers anything unexpected with a generic sentence and logs it", async () => {
    build.run.mockRejectedValueOnce(new Error("storage is away"));
    const response = await post();
    expect(response.status).toBe(500);
    const text = await response.text();
    expect(text).toBe("Something went wrong.");
    expect(text).not.toContain("storage is away");
    expect(build.logged).toHaveBeenCalledTimes(1);
  });
});
