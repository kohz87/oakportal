import { beforeEach, describe, expect, it, vi } from "vitest";
import { PermissionError } from "@/lib/errors";

const uploadVaultDocument = vi.fn();
const updateVaultDocument = vi.fn();
const extractDocument = vi.fn();
const requirePermission = vi.fn();
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({ workspaceId: "w1" }) }));
vi.mock("@/lib/permissions/require-permission", () => ({ requirePermission: (...args: unknown[]) => requirePermission(...args) }));
vi.mock("@/server/intake/extraction/resolve-bizfile-model", () => ({ resolveBizfileModel: vi.fn(async () => "auto") }));
vi.mock("../_lib/effective-bizfile-model", () => ({ effectiveBizfileModel: async () => "auto" }));
vi.mock("@/server/vault/upload-vault-document", () => ({ uploadVaultDocument: (...args: unknown[]) => uploadVaultDocument(...args) }));
vi.mock("@/server/vault/update-vault-document", () => ({ updateVaultDocument: (...args: unknown[]) => updateVaultDocument(...args) }));
vi.mock("@/server/intake/extraction/extract-document", () => ({ extractDocument: (...args: unknown[]) => extractDocument(...args) }));

import { uploadBizfileAction } from "./upload-bizfile-action";

function form(companyId: string): FormData {
  const data = new FormData();
  data.set("file", new File([new Uint8Array([1, 2, 3])], "bizfile.pdf", { type: "application/pdf" }));
  data.set("companyId", companyId);
  return data;
}

beforeEach(() => {
  vi.clearAllMocks();
  requirePermission.mockResolvedValue(undefined);
  uploadVaultDocument.mockResolvedValue({ documentId: "d1" });
});

describe("uploadBizfileAction for a new company", () => {
  it("stores nothing when the person may not create companies", async () => {
    requirePermission.mockImplementation(async (_ctx: unknown, resource: string, action: string) => {
      if (resource === "companies" && action === "create") throw new PermissionError("You do not have permission to create companies.");
    });
    const state = await uploadBizfileAction({ status: "idle" }, form("new"));
    expect(state.status).toBe("error");
    expect(uploadVaultDocument).not.toHaveBeenCalled();
  });
  it("files the BizFile under no company and reads it as a new company", async () => {
    extractDocument.mockResolvedValue({ status: "FAILED", documentId: "d1", message: "x" });
    await uploadBizfileAction({ status: "idle" }, form("new"));
    expect(uploadVaultDocument.mock.calls[0]?.[1]).not.toHaveProperty("companyId");
    expect(updateVaultDocument.mock.calls[0]?.[1]).not.toHaveProperty("companyId");
    expect(extractDocument.mock.calls[0]?.[1]).toMatchObject({ documentId: "d1", newCompany: true });
  });
  it("files it under the chosen company otherwise, and reads nothing as new", async () => {
    extractDocument.mockResolvedValue({ status: "FAILED", documentId: "d1", message: "x" });
    await uploadBizfileAction({ status: "idle" }, form("c1"));
    expect(uploadVaultDocument.mock.calls[0]?.[1]).toMatchObject({ companyId: "c1" });
    expect(extractDocument.mock.calls[0]?.[1]).toMatchObject({ newCompany: false });
  });
  it("hands back the company that already has the UEN, and the item already waiting", async () => {
    extractDocument.mockResolvedValueOnce({ status: "EXISTS", documentId: "d1", companyId: "c9", companyName: "ZZ UX TEST Existing Pte. Ltd." });
    expect(await uploadBizfileAction({ status: "idle" }, form("new"))).toEqual({ status: "exists", documentId: "d1", companyId: "c9", companyName: "ZZ UX TEST Existing Pte. Ltd." });
    extractDocument.mockResolvedValueOnce({ status: "WAITING", documentId: "d1", proposalId: "p9" });
    expect(await uploadBizfileAction({ status: "idle" }, form("new"))).toEqual({ status: "waiting", documentId: "d1", proposalId: "p9" });
  });
  it("says a default is needed when several AI connectors are on and none is the default", async () => {
    extractDocument.mockResolvedValueOnce({ status: "NOT_CONFIGURED", needsDefault: true });
    expect(await uploadBizfileAction({ status: "idle" }, form("c1"))).toEqual({ status: "notConfigured", documentId: "d1", needsDefault: true });
    extractDocument.mockResolvedValueOnce({ status: "NOT_CONFIGURED" });
    expect(await uploadBizfileAction({ status: "idle" }, form("c1"))).toEqual({ status: "notConfigured", documentId: "d1" });
  });
});
