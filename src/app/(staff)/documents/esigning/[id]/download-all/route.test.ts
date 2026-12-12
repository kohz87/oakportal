import { beforeEach, describe, expect, it, vi } from "vitest";
import { ConflictError, PermissionError } from "@/lib/errors";
import { GET } from "./route";

const build = vi.hoisted(() => ({ run: vi.fn(), logged: vi.fn() }));
vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({}) }));
vi.mock("@/lib/log/log-unexpected-error", () => ({ logUnexpectedError: build.logged }));
vi.mock("@/server/esigning/build-completed-zip", () => ({ buildCompletedZip: build.run }));

const get = (search = "") => GET(new Request("http://app.test/x" + search), { params: Promise.resolve({ id: "e1" }) });

describe("Download all", () => {
  beforeEach(() => build.logged.mockClear());

  it("sends the zip as a download", async () => {
    build.run.mockResolvedValueOnce({ bytes: new Uint8Array([1]), name: "Files.zip" });
    const response = await get();
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Disposition")).toContain("attachment");
  });

  it("goes back to the envelope's page, keeping where the person came from, and logs what was not expected", async () => {
    build.run.mockRejectedValueOnce(new Error("storage is away"));
    const response = await get("?back=%2Fcompanies%2Fc1");
    expect(response.status).toBe(303);
    expect(response.headers.get("Location")).toBe("/documents/esigning/e1?download=failed&back=%2Fcompanies%2Fc1");
    expect(build.logged).toHaveBeenCalledTimes(1);
  });

  it.each([
    [new PermissionError("No."), "denied"],
    [new ConflictError("The files are not ready yet."), "not-ready"],
  ])("says why for %s, without logging a refusal", async (error, reason) => {
    build.run.mockRejectedValueOnce(error);
    expect((await get()).headers.get("Location")).toBe("/documents/esigning/e1?download=" + reason);
    expect(build.logged).not.toHaveBeenCalled();
  });
});
