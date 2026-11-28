import { beforeEach, describe, expect, it, vi } from "vitest";
import { PermissionError } from "@/lib/errors";

const requireCtx = vi.fn();
const listCompanyOptions = vi.fn();
const logUnexpectedError = vi.fn();
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx }));
vi.mock("@/server/companies/list-company-options", () => ({ listCompanyOptions }));
vi.mock("@/lib/log/log-unexpected-error", () => ({ logUnexpectedError }));

describe("searchCompanyOptionsAction", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("returns [] quietly when the person may not read companies", async () => {
    requireCtx.mockResolvedValue({});
    listCompanyOptions.mockRejectedValue(new PermissionError());
    const { searchCompanyOptionsAction } = await import("./search-company-options-action");
    expect(await searchCompanyOptionsAction("kopi")).toEqual([]);
    expect(logUnexpectedError).not.toHaveBeenCalled();
  });

  it("logs any other error but still returns [] to the screen", async () => {
    requireCtx.mockResolvedValue({});
    listCompanyOptions.mockRejectedValue(new Error("connection refused"));
    const { searchCompanyOptionsAction } = await import("./search-company-options-action");
    expect(await searchCompanyOptionsAction("kopi")).toEqual([]);
    expect(logUnexpectedError).toHaveBeenCalledTimes(1);
  });
});
